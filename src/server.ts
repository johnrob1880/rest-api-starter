import express, { Application } from 'express';
import * as dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';
import { appConfig } from '@config/app';
import { validateJwtConfig } from '@config/jwt';
import { testDatabaseConnection, closeDatabaseConnection } from '@config/database';
import { Logger } from '@shared/infrastructure/logging/Logger';
import { errorHandler, notFoundHandler } from '@shared/infrastructure/http/ErrorHandler';
import { healthRouter } from '@shared/infrastructure/http/health.router';
import { requestLogger } from '@shared/infrastructure/http/RequestLogger';
import iamRoutes from '@modules/iam/presentation/http/routes';
import { TokenCleanupJob } from '@modules/iam/infrastructure/jobs/TokenCleanupJob';
import { RefreshTokenRepository } from '@modules/iam/infrastructure/persistence/RefreshTokenRepository';
import { RevokedTokenRepository } from '@modules/iam/infrastructure/persistence/RevokedTokenRepository';

// Load environment variables
dotenv.config();

/**
 * Create and configure Express application
 */
function createApp(): Application {
  const app = express();

  // Middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Request logging with correlation IDs
  app.use(requestLogger);

  // TODO: Add CORS middleware when needed
  // TODO: Add rate limiting middleware for auth endpoints

  // Health check routes
  app.use('/health', healthRouter);
  app.use('/ready', healthRouter);

  // API routes
  app.use('/v1', iamRoutes);

  // API documentation
  const openApiPath = path.join(__dirname, 'modules', 'iam', 'presentation', 'openapi', 'iam-spec.yaml');
  if (fs.existsSync(openApiPath)) {
    const openApiSpec = yaml.parse(fs.readFileSync(openApiPath, 'utf8'));
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, {
      customSiteTitle: 'REST API Starter - IAM API Documentation',
      customCss: '.swagger-ui .topbar { display: none }',
    }));
    Logger.info('OpenAPI documentation available at /api-docs');
  } else {
    Logger.warn('OpenAPI spec not found at', { path: openApiPath });
  }

  // Error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

/**
 * Start the application server
 */
async function startServer(): Promise<void> {
  try {
    // Validate configuration
    Logger.info('Validating configuration...');
    validateJwtConfig();
    Logger.info('Configuration validated successfully');

    // Test database connection
    Logger.info('Testing database connection...');
    await testDatabaseConnection();
    Logger.info('Database connection successful');

    // Create Express app
    const app = createApp();

    // Start token cleanup job
    const cleanupJob = new TokenCleanupJob(
      new RefreshTokenRepository(),
      new RevokedTokenRepository(),
      60 * 60 * 1000 // Run every hour
    );
    cleanupJob.start();
    Logger.info('Token cleanup job started');

    // Start server
    const server = app.listen(appConfig.port, () => {
      Logger.info(`Server started successfully`, {
        port: appConfig.port,
        env: appConfig.env,
        apiVersion: appConfig.apiVersion,
      });
    });

    // Graceful shutdown
    const shutdown = async (signal: string): Promise<void> => {
      Logger.info(`${signal} received, shutting down gracefully...`);

      // Stop cleanup job
      cleanupJob.stop();

      server.close(async () => {
        Logger.info('HTTP server closed');

        try {
          await closeDatabaseConnection();
          Logger.info('Shutdown completed successfully');
          process.exit(0);
        } catch (error) {
          Logger.error('Error during shutdown', { error: (error as Error).message });
          process.exit(1);
        }
      });

      // Force shutdown after 30 seconds
      setTimeout(() => {
        Logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 30000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    Logger.error('Failed to start server', {
      error: (error as Error).message,
      stack: (error as Error).stack,
    });
    process.exit(1);
  }
}

// Start server if this file is executed directly
if (require.main === module) {
  startServer();
}

export { createApp, startServer };

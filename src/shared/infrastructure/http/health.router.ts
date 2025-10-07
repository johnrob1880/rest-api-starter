import { Router, Request, Response } from 'express';
import { buildHealthLinks } from '@shared/infrastructure/http/HateoasBuilder';
import { asyncHandler } from '@shared/infrastructure/http/ErrorHandler';
import { checkDatabaseHealth } from '@config/database';
import { ServiceUnavailableError } from '@shared/infrastructure/http/ErrorHandler';

const router = Router();

/**
 * Health check endpoint
 * GET /health
 * Returns basic health status (liveness probe)
 */
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const response = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      _links: buildHealthLinks(),
    };

    res.status(200).json(response);
  })
);

/**
 * Readiness check endpoint
 * GET /ready
 * Returns readiness status including database connectivity (readiness probe)
 */
router.get(
  '/ready',
  asyncHandler(async (req: Request, res: Response) => {
    // Check database health
    const isDatabaseHealthy = await checkDatabaseHealth();

    if (!isDatabaseHealthy) {
      throw new ServiceUnavailableError('Database is not available');
    }

    const response = {
      status: 'ready',
      timestamp: new Date().toISOString(),
      checks: {
        database: 'healthy',
      },
      _links: buildHealthLinks(),
    };

    res.status(200).json(response);
  })
);

export const healthRouter = router;

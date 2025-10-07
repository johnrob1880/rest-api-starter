import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '@modules/iam/infrastructure/database/schema';
import { Logger } from '@shared/infrastructure/logging/Logger';

/**
 * Database configuration and connection pool setup
 * Implements connection pooling with retry logic for resilience
 */

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/api_starter';

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 2000;

/**
 * PostgreSQL connection pool configuration
 * Uses recommended pool settings for API workloads
 */
export const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 10000, // Return error after 10 seconds if connection cannot be established
});

/**
 * Drizzle ORM instance with schema
 */
export const db = drizzle(pool, { schema });

/**
 * Test database connectivity with retry logic
 * @returns Promise that resolves when connection is established
 * @throws Error if connection fails after all retries
 */
export async function testDatabaseConnection(): Promise<void> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const client = await pool.connect();
      await client.query('SELECT NOW()');
      client.release();
      Logger.info('Database connection established', { attempt });
      return;
    } catch (error) {
      lastError = error as Error;
      Logger.warn(`Database connection attempt ${attempt}/${MAX_RETRIES} failed`, {
        error: lastError.message,
        attempt,
      });

      if (attempt < MAX_RETRIES) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
  }

  Logger.error('Failed to connect to database after all retries', {
    error: lastError?.message,
    maxRetries: MAX_RETRIES,
  });

  throw new Error(`Database connection failed after ${MAX_RETRIES} attempts: ${lastError?.message}`);
}

/**
 * Gracefully close database connections
 */
export async function closeDatabaseConnection(): Promise<void> {
  try {
    await pool.end();
    Logger.info('Database connection pool closed');
  } catch (error) {
    Logger.error('Error closing database connection pool', { error: (error as Error).message });
    throw error;
  }
}

/**
 * Check database health status
 * Used by readiness probe
 */
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    return true;
  } catch (error) {
    Logger.error('Database health check failed', { error: (error as Error).message });
    return false;
  }
}

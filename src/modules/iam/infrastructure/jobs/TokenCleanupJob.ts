import { Logger } from '../../../../shared/infrastructure/logging/Logger';
import { RefreshTokenRepository } from '../persistence/RefreshTokenRepository';
import { RevokedTokenRepository } from '../persistence/RevokedTokenRepository';

/**
 * Token Cleanup Job
 *
 * Periodically removes expired tokens from the database:
 * - Expired refresh tokens (older than 7 days)
 * - Expired revoked tokens (past their original JWT expiration)
 *
 * This job prevents unbounded growth of token tables and maintains database performance.
 */
export class TokenCleanupJob {
  private intervalId: NodeJS.Timeout | null = null;

  constructor(
    private readonly refreshTokenRepo: RefreshTokenRepository,
    private readonly revokedTokenRepo: RevokedTokenRepository,
    private readonly intervalMs: number = 60 * 60 * 1000 // Default: 1 hour
  ) {}

  /**
   * Start the cleanup job with the configured interval
   */
  start(): void {
    if (this.intervalId) {
      Logger.warn('Token cleanup job is already running');
      return;
    }

    Logger.info('Starting token cleanup job', {
      intervalMs: this.intervalMs,
      intervalMinutes: this.intervalMs / 60000,
    });

    // Run immediately on start
    this.runCleanup().catch((error) => {
      Logger.error('Initial token cleanup failed', { error });
    });

    // Then run periodically
    this.intervalId = setInterval(() => {
      this.runCleanup().catch((error) => {
        Logger.error('Scheduled token cleanup failed', { error });
      });
    }, this.intervalMs);
  }

  /**
   * Stop the cleanup job
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      Logger.info('Token cleanup job stopped');
    }
  }

  /**
   * Execute the cleanup process
   */
  private async runCleanup(): Promise<void> {
    const startTime = Date.now();
    Logger.info('Starting token cleanup');

    try {
      // Clean up expired refresh tokens
      const expiredRefreshTokens = await this.refreshTokenRepo.deleteExpired();

      // Clean up expired revoked tokens
      const expiredRevokedTokens = await this.revokedTokenRepo.deleteExpired();

      const duration = Date.now() - startTime;

      Logger.info('Token cleanup completed', {
        expiredRefreshTokens,
        expiredRevokedTokens,
        totalDeleted: expiredRefreshTokens + expiredRevokedTokens,
        durationMs: duration,
      });
    } catch (error) {
      const duration = Date.now() - startTime;
      Logger.error('Token cleanup failed', {
        error,
        durationMs: duration,
      });
      throw error;
    }
  }

  /**
   * Manually trigger a cleanup (useful for testing or administrative tasks)
   */
  async triggerManualCleanup(): Promise<{ expiredRefreshTokens: number; expiredRevokedTokens: number }> {
    Logger.info('Manual token cleanup triggered');

    const expiredRefreshTokens = await this.refreshTokenRepo.deleteExpired();
    const expiredRevokedTokens = await this.revokedTokenRepo.deleteExpired();

    return {
      expiredRefreshTokens,
      expiredRevokedTokens,
    };
  }
}

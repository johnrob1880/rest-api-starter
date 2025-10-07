import { eq, lt } from 'drizzle-orm';
import { db } from '@config/database';
import { revokedTokens } from '../database/schema';
import { IRevokedTokenRepository } from '../../domain/IRevokedTokenRepository';
import { Logger } from '@shared/infrastructure/logging/Logger';

/**
 * RevokedTokenRepository Implementation
 * Drizzle ORM adapter for RevokedToken persistence
 *
 * Responsibilities:
 * - Track revoked JWT access tokens by JTI
 * - Check if token is in revocation list
 * - Clean up expired tokens
 */
export class RevokedTokenRepository implements IRevokedTokenRepository {
  /**
   * Add a JWT ID to the revocation list
   */
  async add(jti: string, expiresAt: Date): Promise<void> {
    try {
      await db.insert(revokedTokens).values({
        jti,
        expiresAt,
        // revokedAt uses defaultNow() from schema
      });

      Logger.info('Token added to revocation list', { jti });
    } catch (error) {
      Logger.error('Error adding token to revocation list', {
        jti,
        error: (error as Error).message,
      });
      throw error;
    }
  }

  /**
   * Check if a JWT ID is in the revocation list
   */
  async isRevoked(jti: string): Promise<boolean> {
    try {
      const result = await db
        .select({ tokenId: revokedTokens.tokenId })
        .from(revokedTokens)
        .where(eq(revokedTokens.jti, jti))
        .limit(1);

      return result.length > 0;
    } catch (error) {
      Logger.error('Error checking if token is revoked', {
        jti,
        error: (error as Error).message,
      });
      throw error;
    }
  }

  /**
   * Delete expired tokens from revocation list (cleanup job)
   */
  async deleteExpired(): Promise<number> {
    try {
      const now = new Date();
      const result = await db.delete(revokedTokens).where(lt(revokedTokens.expiresAt, now));

      const deletedCount = result.rowCount || 0;
      Logger.info('Expired tokens deleted from revocation list', { deletedCount });

      return deletedCount;
    } catch (error) {
      Logger.error('Error deleting expired tokens from revocation list', {
        error: (error as Error).message,
      });
      throw error;
    }
  }
}

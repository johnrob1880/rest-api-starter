import { eq, and, lt } from 'drizzle-orm';
import { db } from '@config/database';
import { refreshTokens } from '../database/schema';
import { RefreshToken } from '../../domain/entities/RefreshToken';
import { IRefreshTokenRepository } from '../../domain/IRefreshTokenRepository';

/**
 * RefreshTokenRepository Implementation
 *
 * Drizzle ORM implementation of refresh token persistence.
 * Handles storage, retrieval, and revocation of refresh tokens.
 */
export class RefreshTokenRepository implements IRefreshTokenRepository {
  /**
   * Save a refresh token to the database
   * Uses upsert (INSERT ... ON CONFLICT UPDATE) to handle both create and update
   */
  async save(token: RefreshToken): Promise<void> {
    const data = token.toPersistence();

    await db
      .insert(refreshTokens)
      .values({
        tokenId: data.tokenId,
        userId: data.userId,
        tokenHash: data.tokenHash,
        expiresAt: data.expiresAt,
        createdAt: data.createdAt,
        isRevoked: data.isRevoked,
        revokedAt: data.revokedAt,
      })
      .onConflictDoUpdate({
        target: refreshTokens.tokenId,
        set: {
          isRevoked: data.isRevoked,
          revokedAt: data.revokedAt,
        },
      });
  }

  /**
   * Find refresh token by token hash
   */
  async findByTokenHash(hash: string): Promise<RefreshToken | null> {
    const [row] = await db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, hash))
      .limit(1);

    if (!row) {
      return null;
    }

    return RefreshToken.fromPersistence({
      tokenId: row.tokenId,
      userId: row.userId,
      tokenHash: row.tokenHash,
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
      isRevoked: row.isRevoked,
      revokedAt: row.revokedAt,
    });
  }

  /**
   * Find all refresh tokens for a user
   */
  async findByUserId(userId: string): Promise<RefreshToken[]> {
    const rows = await db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.userId, userId));

    return rows.map(row =>
      RefreshToken.fromPersistence({
        tokenId: row.tokenId,
        userId: row.userId,
        tokenHash: row.tokenHash,
        expiresAt: row.expiresAt,
        createdAt: row.createdAt,
        isRevoked: row.isRevoked,
        revokedAt: row.revokedAt,
      })
    );
  }

  /**
   * Revoke a specific refresh token
   */
  async revoke(tokenId: string): Promise<void> {
    await db
      .update(refreshTokens)
      .set({
        isRevoked: true,
        revokedAt: new Date(),
      })
      .where(eq(refreshTokens.tokenId, tokenId));
  }

  /**
   * Revoke all refresh tokens for a user
   * Used during logout with single-session policy
   * Returns number of tokens revoked
   */
  async revokeAllByUserId(userId: string): Promise<number> {
    const result = await db
      .update(refreshTokens)
      .set({
        isRevoked: true,
        revokedAt: new Date(),
      })
      .where(
        and(
          eq(refreshTokens.userId, userId),
          eq(refreshTokens.isRevoked, false)
        )
      );

    return result.rowCount ?? 0;
  }

  /**
   * Delete expired tokens (cleanup job)
   * Returns number of deleted tokens
   */
  async deleteExpired(): Promise<number> {
    const now = new Date();
    const result = await db
      .delete(refreshTokens)
      .where(lt(refreshTokens.expiresAt, now));

    // Drizzle doesn't return row count directly, so we estimate
    // In production, you might want to use a raw query to get exact count
    return result.rowCount ?? 0;
  }
}

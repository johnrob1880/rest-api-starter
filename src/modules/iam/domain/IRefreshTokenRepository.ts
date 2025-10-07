import { RefreshToken } from './entities/RefreshToken';

/**
 * RefreshTokenRepository Interface
 *
 * Abstracts persistence for RefreshToken entities.
 * Implementation resides in infrastructure layer.
 */
export interface IRefreshTokenRepository {
  /**
   * Save a refresh token to persistence
   */
  save(token: RefreshToken): Promise<void>;

  /**
   * Find refresh token by token hash
   */
  findByTokenHash(hash: string): Promise<RefreshToken | null>;

  /**
   * Find all refresh tokens for a user
   */
  findByUserId(userId: string): Promise<RefreshToken[]>;

  /**
   * Revoke a specific refresh token
   */
  revoke(tokenId: string): Promise<void>;

  /**
   * Revoke all refresh tokens for a user
   * Used during logout with single-session policy
   * Returns number of tokens revoked
   */
  revokeAllByUserId(userId: string): Promise<number>;

  /**
   * Delete expired tokens (cleanup job)
   */
  deleteExpired(): Promise<number>;
}

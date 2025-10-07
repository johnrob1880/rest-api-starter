/**
 * RevokedToken Repository Interface
 *
 * Domain abstraction for RevokedToken persistence
 * Implementation in infrastructure layer
 */

export interface IRevokedTokenRepository {
  /**
   * Add a JWT ID to the revocation list
   * @param jti JWT ID from token claims
   * @param expiresAt Original token expiration (for cleanup)
   */
  add(jti: string, expiresAt: Date): Promise<void>;

  /**
   * Check if a JWT ID is in the revocation list
   * @param jti JWT ID from token claims
   * @returns true if revoked, false otherwise
   */
  isRevoked(jti: string): Promise<boolean>;

  /**
   * Delete expired tokens from revocation list (cleanup job)
   * @returns Number of deleted tokens
   */
  deleteExpired(): Promise<number>;
}

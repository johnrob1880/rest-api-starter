/**
 * JWT Configuration
 * Centralized JWT token settings for access and refresh tokens
 */

export const jwtConfig = {
  /**
   * Secret key for signing JWT tokens
   * MUST be at least 32 characters in production
   */
  secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production-min-32-chars',

  /**
   * Access token expiration time
   * Short-lived tokens for API access (default: 15 minutes)
   */
  accessTokenExpiration: process.env.JWT_ACCESS_TOKEN_EXPIRATION || '15m',

  /**
   * Refresh token expiration time
   * Long-lived tokens for token refresh (default: 7 days)
   */
  refreshTokenExpiration: process.env.JWT_REFRESH_TOKEN_EXPIRATION || '7d',

  /**
   * JWT algorithm
   * Using HMAC with SHA-256
   */
  algorithm: 'HS256' as const,

  /**
   * Token issuer
   */
  issuer: 'rest-api-starter',

  /**
   * Token audience
   */
  audience: 'rest-api-starter-users',
};

/**
 * Validate JWT configuration on startup
 * @throws Error if configuration is invalid
 */
export function validateJwtConfig(): void {
  if (!jwtConfig.secret || jwtConfig.secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }

  if (process.env.NODE_ENV === 'production' &&
      jwtConfig.secret === 'your-super-secret-jwt-key-change-this-in-production-min-32-chars') {
    throw new Error('JWT_SECRET must be changed in production environment');
  }
}

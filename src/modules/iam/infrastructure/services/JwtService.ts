import jwt, { Algorithm } from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { jwtConfig } from '@config/jwt';

/**
 * JWT Payload Structure
 */
export interface JwtPayload {
  sub: string;        // Subject (userId)
  email: string;      // User email
  jti: string;        // JWT ID (unique token identifier)
  iat: number;        // Issued at (timestamp)
  exp: number;        // Expiration (timestamp)
  iss: string;        // Issuer
  aud: string;        // Audience
}

/**
 * Token Pair Result
 */
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessTokenJti: string;
  refreshTokenJti: string;
  expiresIn: number;  // Access token expiration in seconds
}

/**
 * JwtService
 *
 * Handles JWT token creation, verification, and decoding.
 * Used by authentication flow for access and refresh tokens.
 */
export class JwtService {
  /**
   * Generate access and refresh token pair
   *
   * @param userId User ID to embed in token
   * @param email User email to embed in token
   * @returns Token pair with JWTs and metadata
   */
  generateTokenPair(userId: string, email: string): TokenPair {
    const accessTokenJti = randomUUID();
    const refreshTokenJti = randomUUID();

    // Generate access token (15 minutes)
    const accessToken = jwt.sign(
      {
        sub: userId,
        email,
        jti: accessTokenJti,
      },
      jwtConfig.secret,
      {
        expiresIn: jwtConfig.accessTokenExpiration,
        algorithm: jwtConfig.algorithm as Algorithm,
        issuer: jwtConfig.issuer,
        audience: jwtConfig.audience,
      } as jwt.SignOptions
    );

    // Generate refresh token (7 days)
    const refreshToken = jwt.sign(
      {
        sub: userId,
        email,
        jti: refreshTokenJti,
      },
      jwtConfig.secret,
      {
        expiresIn: jwtConfig.refreshTokenExpiration,
        algorithm: jwtConfig.algorithm as Algorithm,
        issuer: jwtConfig.issuer,
        audience: jwtConfig.audience,
      } as jwt.SignOptions
    );

    // Calculate expiration in seconds (15 minutes = 900 seconds)
    const expiresIn = this.parseExpirationToSeconds(jwtConfig.accessTokenExpiration);

    return {
      accessToken,
      refreshToken,
      accessTokenJti,
      refreshTokenJti,
      expiresIn,
    };
  }

  /**
   * Verify and decode JWT token
   *
   * @param token JWT token string
   * @returns Decoded payload
   * @throws Error if token is invalid, expired, or malformed
   */
  verifyToken(token: string): JwtPayload {
    try {
      const decoded = jwt.verify(token, jwtConfig.secret, {
        algorithms: [jwtConfig.algorithm as Algorithm],
        issuer: jwtConfig.issuer,
        audience: jwtConfig.audience,
      } as jwt.VerifyOptions) as JwtPayload;

      return decoded;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error('Token expired');
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new Error('Invalid token');
      }
      throw new Error('Token verification failed');
    }
  }

  /**
   * Decode JWT token without verification (for debugging/logging)
   *
   * @param token JWT token string
   * @returns Decoded payload or null if invalid
   */
  decodeToken(token: string): JwtPayload | null {
    try {
      const decoded = jwt.decode(token) as JwtPayload;
      return decoded;
    } catch {
      return null;
    }
  }

  /**
   * Generate unique JWT ID (jti)
   * Used for token revocation tracking
   */
  generateJti(): string {
    return randomUUID();
  }

  /**
   * Calculate expiration timestamp from now
   *
   * @param expiresIn Expiration string (e.g., '15m', '7d')
   * @returns Expiration Date
   */
  calculateExpiration(expiresIn: string): Date {
    const seconds = this.parseExpirationToSeconds(expiresIn);
    return new Date(Date.now() + seconds * 1000);
  }

  /**
   * Parse expiration string to seconds
   *
   * @param expiration Expiration string (e.g., '15m', '7d', '1h')
   * @returns Seconds
   */
  private parseExpirationToSeconds(expiration: string): number {
    const match = expiration.match(/^(\d+)([smhd])$/);
    if (!match) {
      throw new Error(`Invalid expiration format: ${expiration}`);
    }

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 60 * 60;
      case 'd':
        return value * 60 * 60 * 24;
      default:
        throw new Error(`Unsupported time unit: ${unit}`);
    }
  }
}

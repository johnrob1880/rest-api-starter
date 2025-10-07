import { Request, Response, NextFunction } from 'express';
import { JwtService } from '../../../infrastructure/services/JwtService';
import { IRevokedTokenRepository } from '../../../domain/IRevokedTokenRepository';
import { Logger } from '@shared/infrastructure/logging/Logger';

/**
 * Authenticated Request
 * Extends Express Request with authenticated user context
 */
export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    jti: string;
    exp: number;
  };
}

/**
 * AuthMiddleware
 *
 * Verifies JWT access tokens and attaches user context to request
 *
 * Responsibilities:
 * - Extract Bearer token from Authorization header
 * - Verify JWT signature and expiration
 * - Check token revocation status
 * - Attach user context to request for downstream handlers
 */
export class AuthMiddleware {
  constructor(
    private readonly jwtService: JwtService,
    private readonly revokedTokenRepository: IRevokedTokenRepository
  ) {}

  /**
   * Middleware function to authenticate requests
   */
  authenticate = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Extract Bearer token from Authorization header
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({
          type: 'https://api.example.com/errors/unauthorized',
          title: 'Unauthorized',
          status: 401,
          detail: 'Missing or invalid Authorization header',
          instance: req.originalUrl,
        });
        return;
      }

      const token = authHeader.substring(7); // Remove "Bearer " prefix

      // Verify JWT token
      let payload;
      try {
        payload = this.jwtService.verifyToken(token);
      } catch (error) {
        const message = (error as Error).message;
        Logger.warn('JWT verification failed', { error: message, path: req.originalUrl });

        res.status(401).json({
          type: 'https://api.example.com/errors/token-invalid',
          title: 'Token Invalid',
          status: 401,
          detail: message,
          instance: req.originalUrl,
        });
        return;
      }

      // Check if token is revoked
      const isRevoked = await this.revokedTokenRepository.isRevoked(payload.jti);
      if (isRevoked) {
        Logger.warn('Revoked token used', { jti: payload.jti, userId: payload.sub });

        res.status(401).json({
          type: 'https://api.example.com/errors/token-revoked',
          title: 'Token Revoked',
          status: 401,
          detail: 'Token has been revoked (user logged out)',
          instance: req.originalUrl,
        });
        return;
      }

      // Attach user context to request
      req.user = {
        userId: payload.sub,
        email: payload.email,
        jti: payload.jti,
        exp: payload.exp,
      };

      Logger.debug('User authenticated', { userId: payload.sub, email: payload.email });
      next();
    } catch (error) {
      Logger.error('Auth middleware error', { error: (error as Error).message, path: req.originalUrl });

      res.status(500).json({
        type: 'https://api.example.com/errors/internal-error',
        title: 'Internal Server Error',
        status: 500,
        detail: 'An unexpected error occurred during authentication',
        instance: req.originalUrl,
      });
    }
  };
}

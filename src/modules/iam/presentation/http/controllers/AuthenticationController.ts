import { Request, Response, NextFunction } from 'express';
import { LoginUserHandler, RefreshTokenHandler, LogoutUserHandler } from '../../../application/handlers/CommandHandlers';
import { LoginUser } from '../../../application/commands/LoginUser';
import { RefreshToken as RefreshTokenCommand } from '../../../application/commands/RefreshToken';
import { LogoutUser } from '../../../application/commands/LogoutUser';
import { UserRepository } from '../../../infrastructure/persistence/UserRepository';
import { RefreshTokenRepository } from '../../../infrastructure/persistence/RefreshTokenRepository';
import { RevokedTokenRepository } from '../../../infrastructure/persistence/RevokedTokenRepository';
import { JwtService } from '../../../infrastructure/services/JwtService';
import { LoginRequestSchema } from '../dtos/LoginRequest';
import { RefreshRequestSchema } from '../dtos/RefreshRequest';
import { createLoginResponse } from '../dtos/LoginResponse';
import { Logger } from '@shared/infrastructure/logging/Logger';
import { AuthenticatedRequest } from '../middleware/AuthMiddleware';

/**
 * AuthenticationController
 *
 * Handles authentication-related HTTP requests:
 * - POST /v1/auth/login: User login with email and password
 * - POST /v1/auth/refresh: Refresh access token
 * - POST /v1/auth/logout: User logout with token revocation
 */
export class AuthenticationController {
  private readonly loginUserHandler: LoginUserHandler;
  private readonly refreshTokenHandler: RefreshTokenHandler;
  private readonly logoutUserHandler: LogoutUserHandler;
  private readonly jwtService: JwtService;

  constructor() {
    const userRepository = new UserRepository();
    const refreshTokenRepository = new RefreshTokenRepository();
    const revokedTokenRepository = new RevokedTokenRepository();
    this.jwtService = new JwtService();

    this.loginUserHandler = new LoginUserHandler(
      userRepository,
      refreshTokenRepository,
      this.jwtService
    );

    this.refreshTokenHandler = new RefreshTokenHandler(
      userRepository,
      refreshTokenRepository,
      this.jwtService
    );

    this.logoutUserHandler = new LogoutUserHandler(
      refreshTokenRepository,
      revokedTokenRepository
    );
  }

  /**
   * Handle POST /v1/auth/login
   * Authenticates user and returns JWT tokens
   */
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Validate request body
      const validationResult = LoginRequestSchema.safeParse(req.body);
      if (!validationResult.success) {
        res.status(400).json({
          type: 'https://api.example.com/errors/validation-error',
          title: 'Validation Error',
          status: 400,
          detail: 'One or more fields failed validation',
          instance: req.path,
          errors: validationResult.error.issues.map(err => ({
            field: err.path.join('.'),
            message: err.message,
          })),
        });
        return;
      }

      const { email, password } = validationResult.data;

      // Execute login command
      const command = LoginUser.create(email, password);
      const tokenPair = await this.loginUserHandler.execute(command);

      // Create response with HATEOAS links
      const response = createLoginResponse(
        tokenPair.accessToken,
        tokenPair.refreshToken,
        tokenPair.expiresIn
      );

      Logger.info('Login successful', { email });

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Handle POST /v1/auth/refresh
   * Refreshes access token using refresh token (with token rotation)
   */
  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Validate request body
      const validationResult = RefreshRequestSchema.safeParse(req.body);
      if (!validationResult.success) {
        res.status(400).json({
          type: 'https://api.example.com/errors/validation-error',
          title: 'Validation Error',
          status: 400,
          detail: 'One or more fields failed validation',
          instance: req.path,
          errors: validationResult.error.issues.map(err => ({
            field: err.path.join('.'),
            message: err.message,
          })),
        });
        return;
      }

      const { refreshToken } = validationResult.data;

      // Execute refresh token command
      const command = RefreshTokenCommand.create(refreshToken);
      const tokenPair = await this.refreshTokenHandler.execute(command);

      // Create response with HATEOAS links
      const response = createLoginResponse(
        tokenPair.accessToken,
        tokenPair.refreshToken,
        tokenPair.expiresIn
      );

      Logger.info('Token refresh successful');

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Handle POST /v1/auth/logout
   * Logs out user by revoking access token and all refresh tokens
   * Requires AuthMiddleware (authenticated request)
   */
  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;

      // Extract user data from authenticated request
      if (!authReq.user) {
        res.status(401).json({
          type: 'https://api.example.com/errors/unauthorized',
          title: 'Unauthorized',
          status: 401,
          detail: 'Authentication required',
          instance: req.path,
        });
        return;
      }

      const { userId, jti, exp } = authReq.user;

      // Validate exp is present
      if (!exp || typeof exp !== 'number') {
        res.status(400).json({
          type: 'https://api.example.com/errors/invalid-token',
          title: 'Invalid Token',
          status: 400,
          detail: 'Token expiration time is missing or invalid',
          instance: req.path,
        });
        return;
      }

      // Convert exp (seconds since epoch) to Date
      const expiresAt = new Date(exp * 1000);

      // Validate the date is valid
      if (isNaN(expiresAt.getTime())) {
        res.status(400).json({
          type: 'https://api.example.com/errors/invalid-token',
          title: 'Invalid Token',
          status: 400,
          detail: 'Token expiration time is invalid',
          instance: req.path,
        });
        return;
      }

      // Execute logout command
      const command = LogoutUser.create(userId, jti, expiresAt);
      await this.logoutUserHandler.execute(command);

      Logger.info('Logout successful', { userId });

      // Return 204 No Content
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}

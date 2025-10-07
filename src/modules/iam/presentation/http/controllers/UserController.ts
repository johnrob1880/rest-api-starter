import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/AuthMiddleware';
import { GetUserProfile } from '../../../application/queries/GetUserProfile';
import { GetUserProfileHandler } from '../../../application/handlers/QueryHandlers';
import { IUserRepository } from '../../../domain/IUserRepository';
import { Result } from '@shared/types';
import { Logger } from '@shared/infrastructure/logging/Logger';
import { HateoasBuilder } from '@shared/infrastructure/http/HateoasBuilder';

/**
 * UserController
 *
 * Handles user profile and user-related endpoints
 *
 * Part of User Story 3: Protected Resource Access
 */
export class UserController {
  private readonly getUserProfileHandler: GetUserProfileHandler;

  constructor(userRepository: IUserRepository) {
    this.getUserProfileHandler = new GetUserProfileHandler(userRepository);
  }

  /**
   * GET /v1/users/me
   * Get authenticated user's profile
   */
  async getProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // User context is attached by AuthMiddleware
      if (!req.user) {
        res.status(401).json({
          type: 'https://api.example.com/errors/unauthorized',
          title: 'Unauthorized',
          status: 401,
          detail: 'User context not found',
          instance: req.originalUrl,
        });
        return;
      }

      const query: GetUserProfile = {
        userId: req.user.userId,
      };

      const result = await this.getUserProfileHandler.execute(query);

      if (!Result.isOk(result)) {
        if (result.error.message === 'User not found') {
          res.status(404).json({
            type: 'https://api.example.com/errors/not-found',
            title: 'Not Found',
            status: 404,
            detail: 'User not found',
            instance: req.originalUrl,
          });
          return;
        }

        throw result.error;
      }

      const profile = result.data;

      // Build HATEOAS links for user profile
      const links = HateoasBuilder.create()
        .addSelfLink('/v1/users/me')
        .addLink('logout', '/v1/auth/logout', 'POST', 'Logout and revoke tokens')
        .getLinks();

      // Return user profile with hypermedia links
      res.status(200).json({
        userId: profile.userId,
        email: profile.email,
        createdAt: profile.createdAt.toISOString(),
        lastLoginAt: profile.lastLoginAt ? profile.lastLoginAt.toISOString() : null,
        _links: links,
      });
    } catch (error) {
      Logger.error('Error getting user profile', {
        userId: req.user?.userId,
        error: (error as Error).message,
      });

      res.status(500).json({
        type: 'https://api.example.com/errors/internal-error',
        title: 'Internal Server Error',
        status: 500,
        detail: 'An unexpected error occurred',
        instance: req.originalUrl,
      });
    }
  }
}

/**
 * Query Handlers
 *
 * CQRS Query Handlers for read-only operations
 * Handlers return DTOs optimized for API responses
 */

import { GetUserProfile } from '../queries/GetUserProfile';
import { IUserRepository } from '../../domain/IUserRepository';
import { Result } from '@shared/types';
import { Logger } from '@shared/infrastructure/logging/Logger';

/**
 * GetUserProfile Query Handler
 * Retrieves user profile information for authenticated user
 */
export class GetUserProfileHandler {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(query: GetUserProfile): Promise<Result<UserProfileDTO, Error>> {
    try {
      const user = await this.userRepository.findById(query.userId);

      if (!user) {
        Logger.warn('User not found for profile query', { userId: query.userId });
        return Result.fail(new Error('User not found'));
      }

      const profile: UserProfileDTO = {
        userId: user.getUserId(),
        email: user.getEmailValue(),
        createdAt: user.getCreatedAt(),
        lastLoginAt: user.getLastLoginAt(),
      };

      return Result.ok(profile);
    } catch (error) {
      Logger.error('Error executing GetUserProfile query', {
        userId: query.userId,
        error: (error as Error).message,
      });
      return Result.fail(error as Error);
    }
  }
}

/**
 * User Profile Data Transfer Object
 * Read-optimized structure for API responses
 */
export interface UserProfileDTO {
  userId: string;
  email: string;
  createdAt: Date;
  lastLoginAt: Date | null;
}

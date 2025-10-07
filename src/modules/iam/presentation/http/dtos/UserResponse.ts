import { UserDTO } from '../../../domain/aggregates/User';
import { Link, buildUserLinks, buildRegistrationLinks } from '@shared/infrastructure/http/HateoasBuilder';

/**
 * UserResponse DTO
 * API response format for user data with HATEOAS links
 *
 * Follows HAL (Hypertext Application Language) format
 * Complies with REST API Level 3 (Richardson Maturity Model)
 */
export interface UserResponse {
  userId: string;
  email: string;
  createdAt: string;
  lastLoginAt: string | null;
  _links: Record<string, Link>;
}

/**
 * Convert UserDTO to UserResponse with HATEOAS links
 * @param user UserDTO from domain
 * @param context Response context (registration vs profile view)
 * @returns UserResponse with hypermedia links
 */
export function toUserResponse(
  user: UserDTO,
  context: 'registration' | 'profile' = 'profile'
): UserResponse {
  const links = context === 'registration'
    ? buildRegistrationLinks(user.userId)
    : buildUserLinks(user.userId);

  return {
    userId: user.userId,
    email: user.email,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
    _links: links,
  };
}

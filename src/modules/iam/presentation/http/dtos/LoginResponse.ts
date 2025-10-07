/**
 * Login Response DTO
 *
 * Response structure for successful authentication.
 * Includes access token, refresh token, expiration info, and HATEOAS links.
 */

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;      // Access token expiration in seconds (900 = 15 minutes)
  tokenType: 'Bearer';
  _links: {
    self: {
      href: string;
    };
    profile: {
      href: string;
    };
    refresh: {
      href: string;
      method: 'POST';
    };
    logout: {
      href: string;
      method: 'POST';
    };
  };
}

/**
 * Helper function to create LoginResponse with HATEOAS links
 */
export function createLoginResponse(
  accessToken: string,
  refreshToken: string,
  expiresIn: number
): LoginResponse {
  return {
    accessToken,
    refreshToken,
    expiresIn,
    tokenType: 'Bearer',
    _links: {
      self: {
        href: '/v1/auth/login',
      },
      profile: {
        href: '/v1/users/me',
      },
      refresh: {
        href: '/v1/auth/refresh',
        method: 'POST',
      },
      logout: {
        href: '/v1/auth/logout',
        method: 'POST',
      },
    },
  };
}

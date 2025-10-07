/**
 * RefreshToken Command
 *
 * Command to refresh an access token using a valid refresh token.
 * Implements token rotation for enhanced security.
 */

export interface RefreshTokenCommand {
  refreshToken: string;
}

export class RefreshToken {
  constructor(public readonly refreshToken: string) {}

  static create(refreshToken: string): RefreshToken {
    return new RefreshToken(refreshToken);
  }
}

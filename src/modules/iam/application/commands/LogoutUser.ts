/**
 * LogoutUser Command
 *
 * Command to log out a user by revoking their tokens.
 * Requires the access token JTI and user ID for revocation.
 */

export interface LogoutUserCommand {
  userId: string;
  jti: string;
  expiresAt: Date;
}

export class LogoutUser {
  constructor(
    public readonly userId: string,
    public readonly jti: string,
    public readonly expiresAt: Date
  ) {}

  static create(userId: string, jti: string, expiresAt: Date): LogoutUser {
    return new LogoutUser(userId, jti, expiresAt);
  }
}

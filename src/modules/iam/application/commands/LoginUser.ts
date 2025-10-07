/**
 * LoginUser Command
 *
 * Command to authenticate a user with email and password credentials.
 * Returns JWT access token and refresh token on successful authentication.
 */

export interface LoginUserCommand {
  email: string;
  password: string;
}

export class LoginUser {
  constructor(
    public readonly email: string,
    public readonly password: string
  ) {}

  static create(email: string, password: string): LoginUser {
    return new LoginUser(email, password);
  }
}

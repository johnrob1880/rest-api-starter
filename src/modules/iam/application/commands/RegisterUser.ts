import { Command } from '@shared/types';
import { randomUUID } from 'crypto';

/**
 * RegisterUser Command
 * Command to register a new user account
 *
 * CQRS Command Pattern:
 * - Represents the intent to register a user
 * - Handled by RegisterUserHandler
 * - Immutable once created
 */
export class RegisterUserCommand implements Command {
  readonly commandId: string;
  readonly commandType: string = 'RegisterUser';
  readonly timestamp: Date;

  constructor(
    public readonly email: string,
    public readonly password: string
  ) {
    this.commandId = randomUUID();
    this.timestamp = new Date();
  }

  /**
   * Get email from command
   */
  getEmail(): string {
    return this.email;
  }

  /**
   * Get password from command
   */
  getPassword(): string {
    return this.password;
  }
}

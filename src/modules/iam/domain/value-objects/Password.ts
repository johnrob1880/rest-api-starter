import { Result } from '@shared/types';
import { ValidationError } from '@shared/infrastructure/http/ErrorHandler';

/**
 * Password Value Object
 * Encapsulates password validation logic
 *
 * Validation Rules:
 * - MUST be at least 8 characters
 * - MUST contain at least one uppercase letter
 * - MUST contain at least one lowercase letter
 * - MUST contain at least one digit
 * - MUST contain at least one special character (!@#$%^&*()_+-=[]{}|;:,.<>?)
 *
 * Note: Password hashing is handled by PasswordService (infrastructure layer)
 * This value object only validates the password complexity requirements
 */
export class Password {
  private static readonly MIN_LENGTH = 8;
  private static readonly UPPERCASE_REGEX = /[A-Z]/;
  private static readonly LOWERCASE_REGEX = /[a-z]/;
  private static readonly DIGIT_REGEX = /[0-9]/;
  private static readonly SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/;

  private constructor(private readonly plainValue: string) {}

  /**
   * Create a Password value object from plain text
   * Validates password complexity requirements
   *
   * @param plainPassword Plain text password
   * @returns Result with Password or ValidationError
   */
  static create(plainPassword: string): Result<Password, ValidationError> {
    // Check minimum length
    if (plainPassword.length < this.MIN_LENGTH) {
      return Result.err(
        new ValidationError(
          `Password must be at least ${this.MIN_LENGTH} characters long.`
        )
      );
    }

    // Check for uppercase letter
    if (!this.UPPERCASE_REGEX.test(plainPassword)) {
      return Result.err(
        new ValidationError('Password must contain at least one uppercase letter.')
      );
    }

    // Check for lowercase letter
    if (!this.LOWERCASE_REGEX.test(plainPassword)) {
      return Result.err(
        new ValidationError('Password must contain at least one lowercase letter.')
      );
    }

    // Check for digit
    if (!this.DIGIT_REGEX.test(plainPassword)) {
      return Result.err(
        new ValidationError('Password must contain at least one digit.')
      );
    }

    // Check for special character
    if (!this.SPECIAL_CHAR_REGEX.test(plainPassword)) {
      return Result.err(
        new ValidationError(
          'Password must contain at least one special character (!@#$%^&*()_+-=[]{}|;:,.<>?).'
        )
      );
    }

    return Result.ok(new Password(plainPassword));
  }

  /**
   * Get the plain password value
   * WARNING: Handle with care - should only be used for hashing
   */
  getValue(): string {
    return this.plainValue;
  }

  /**
   * Passwords should not be compared directly
   * Use PasswordService.compare() for hash comparison
   */
  equals(other: Password): boolean {
    if (!other || !(other instanceof Password)) {
      return false;
    }
    // We don't compare plain text passwords
    // This method exists for interface compatibility but should not be used
    return false;
  }
}

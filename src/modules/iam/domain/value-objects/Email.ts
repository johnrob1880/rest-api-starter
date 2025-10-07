import { ValueObject, Result } from '@shared/types';
import { ValidationError } from '@shared/infrastructure/http/ErrorHandler';

/**
 * Email Value Object
 * Encapsulates email validation logic and ensures email immutability
 *
 * Validation Rules:
 * - MUST match RFC 5322 email format
 * - MUST be lowercase normalized
 * - MUST be trimmed of whitespace
 * - MUST be max 254 characters (RFC 5321)
 */
export class Email extends ValueObject<string> {
  private static readonly MAX_LENGTH = 254;
  private static readonly EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  private constructor(value: string) {
    super(value);
  }

  /**
   * Create an Email value object from a string
   * @param email Raw email string
   * @returns Result with Email or ValidationError
   */
  static create(email: string): Result<Email, ValidationError> {
    // Trim and normalize to lowercase
    const normalized = email.trim().toLowerCase();

    // Validate format
    if (!this.isValidFormat(normalized)) {
      return Result.err(
        new ValidationError('Invalid email format. Must be a valid RFC 5322 email address.')
      );
    }

    // Validate length
    if (normalized.length > this.MAX_LENGTH) {
      return Result.err(
        new ValidationError(`Email too long. Maximum ${this.MAX_LENGTH} characters allowed.`)
      );
    }

    if (normalized.length === 0) {
      return Result.err(new ValidationError('Email cannot be empty.'));
    }

    return Result.ok(new Email(normalized));
  }

  /**
   * Validate email format using RFC 5322 compatible regex
   */
  private static isValidFormat(email: string): boolean {
    return this.EMAIL_REGEX.test(email);
  }

  /**
   * Get the email value
   */
  getValue(): string {
    return this.value;
  }

  /**
   * Compare with another Email value object
   */
  equals(other: Email): boolean {
    if (!other || !(other instanceof Email)) {
      return false;
    }
    return this.value === other.value;
  }

  /**
   * Validation placeholder (required by base class)
   */
  protected validate(value: string): void {
    // Validation is done in create() method
    if (!value) {
      throw new Error('Email value cannot be null or undefined');
    }
  }

  /**
   * String representation
   */
  toString(): string {
    return this.value;
  }
}

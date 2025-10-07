import { AggregateRoot } from '@shared/types';
import { Email } from '../value-objects/Email';
import { UserRegistered } from '../events/UserRegistered';
import { UserLoggedIn } from '../events/UserLoggedIn';

/**
 * User Aggregate Root
 * Represents a registered user with authentication credentials
 *
 * Invariants:
 * 1. Email MUST be unique across all users (enforced by repository)
 * 2. Email MUST be valid RFC 5322 format (enforced by Email value object)
 * 3. Password MUST be stored as bcrypt hash with cost factor 10
 * 4. userId MUST be immutable after creation
 * 5. email MUST be immutable after creation (no email changes in MVP)
 * 6. createdAt MUST be immutable after creation
 * 7. updatedAt MUST be updated on any aggregate modification
 * 8. lastLoginAt MUST be updated on successful authentication
 */
export class User extends AggregateRoot<string> {
  private email: Email;
  private passwordHash: string;
  private createdAt: Date;
  private updatedAt: Date;
  private lastLoginAt: Date | null;

  private constructor(
    userId: string,
    email: Email,
    passwordHash: string,
    createdAt: Date,
    updatedAt: Date,
    lastLoginAt: Date | null = null
  ) {
    super(userId);
    this.email = email;
    this.passwordHash = passwordHash;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    this.lastLoginAt = lastLoginAt;
  }

  /**
   * Factory method to create a new User (registration)
   * Emits UserRegistered domain event
   *
   * @param userId Generated UUID v4
   * @param email Validated Email value object
   * @param passwordHash bcrypt hash of password
   * @returns New User aggregate
   */
  static register(userId: string, email: Email, passwordHash: string): User {
    const now = new Date();
    const user = new User(userId, email, passwordHash, now, now, null);

    // Emit domain event
    user.addDomainEvent(
      new UserRegistered(userId, email.getValue(), now)
    );

    return user;
  }

  /**
   * Reconstitute User from persistence
   * Used by repository when loading from database
   *
   * @param userId User ID
   * @param email Email value object
   * @param passwordHash Password hash from database
   * @param createdAt Creation timestamp
   * @param updatedAt Last update timestamp
   * @param lastLoginAt Last login timestamp
   * @returns User aggregate
   */
  static reconstitute(
    userId: string,
    email: Email,
    passwordHash: string,
    createdAt: Date,
    updatedAt: Date,
    lastLoginAt: Date | null
  ): User {
    return new User(userId, email, passwordHash, createdAt, updatedAt, lastLoginAt);
  }

  /**
   * Authenticate user with password
   * Compares provided password hash with stored hash
   *
   * @param passwordHash The password hash to compare (from PasswordService)
   * @returns true if authentication successful, false otherwise
   */
  authenticate(passwordHash: string): boolean {
    return this.passwordHash === passwordHash;
  }

  /**
   * Update last login timestamp
   * Called after successful authentication
   * Emits UserLoggedIn domain event
   */
  updateLastLogin(): void {
    const now = new Date();
    this.lastLoginAt = now;
    this.updatedAt = now;

    // Emit domain event
    this.addDomainEvent(
      new UserLoggedIn(this.getId(), this.email.getValue(), now)
    );
  }

  /**
   * Get user ID
   */
  getUserId(): string {
    return this.getId();
  }

  /**
   * Get email value object
   */
  getEmail(): Email {
    return this.email;
  }

  /**
   * Get email as string
   */
  getEmailValue(): string {
    return this.email.getValue();
  }

  /**
   * Get password hash
   */
  getPasswordHash(): string {
    return this.passwordHash;
  }

  /**
   * Get creation timestamp
   */
  getCreatedAt(): Date {
    return this.createdAt;
  }

  /**
   * Get last update timestamp
   */
  getUpdatedAt(): Date {
    return this.updatedAt;
  }

  /**
   * Get last login timestamp
   */
  getLastLoginAt(): Date | null {
    return this.lastLoginAt;
  }

  /**
   * Convert to DTO for API responses
   */
  toDTO(): UserDTO {
    return {
      userId: this.getId(),
      email: this.email.getValue(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
      lastLoginAt: this.lastLoginAt ? this.lastLoginAt.toISOString() : null,
    };
  }
}

/**
 * User Data Transfer Object
 */
export interface UserDTO {
  userId: string;
  email: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

import { User } from './aggregates/User';

/**
 * UserRepository Interface (Port)
 * Domain-level abstraction for User persistence
 *
 * Following Hexagonal Architecture:
 * - Domain defines the interface (port)
 * - Infrastructure implements the adapter
 * - Enforces dependency inversion principle
 */
export interface IUserRepository {
  /**
   * Find user by email
   * @param email Email address
   * @returns User if found, null otherwise
   */
  findByEmail(email: string): Promise<User | null>;

  /**
   * Find user by ID
   * @param userId User ID
   * @returns User if found, null otherwise
   */
  findById(userId: string): Promise<User | null>;

  /**
   * Save user (create or update)
   * @param user User aggregate
   * @returns Saved user
   */
  save(user: User): Promise<User>;

  /**
   * Check if user exists by email
   * @param email Email address
   * @returns True if exists, false otherwise
   */
  existsByEmail(email: string): Promise<boolean>;

  /**
   * Delete user (for testing/admin purposes)
   * @param userId User ID
   */
  delete(userId: string): Promise<void>;
}

import bcrypt from 'bcrypt';
import { appConfig } from '@config/app';
import { Logger } from '@shared/infrastructure/logging/Logger';

/**
 * PasswordService
 * Infrastructure service for password hashing and comparison using bcrypt
 *
 * Uses bcrypt with cost factor 10 (configurable via appConfig)
 */
export class PasswordService {
  private static readonly SALT_ROUNDS = appConfig.bcryptRounds;

  /**
   * Hash a plain text password using bcrypt
   * @param plainPassword Plain text password
   * @returns Promise with bcrypt hash
   */
  static async hash(plainPassword: string): Promise<string> {
    try {
      const hash = await bcrypt.hash(plainPassword, this.SALT_ROUNDS);
      Logger.debug('Password hashed successfully');
      return hash;
    } catch (error) {
      Logger.error('Error hashing password', {
        error: (error as Error).message,
      });
      throw new Error('Failed to hash password');
    }
  }

  /**
   * Compare plain text password with bcrypt hash
   * @param plainPassword Plain text password
   * @param hashedPassword bcrypt hash from database
   * @returns Promise<boolean> true if passwords match, false otherwise
   */
  static async compare(plainPassword: string, hashedPassword: string): Promise<boolean> {
    try {
      const isMatch = await bcrypt.compare(plainPassword, hashedPassword);
      Logger.debug('Password comparison completed', { isMatch });
      return isMatch;
    } catch (error) {
      Logger.error('Error comparing password', {
        error: (error as Error).message,
      });
      throw new Error('Failed to compare password');
    }
  }

  /**
   * Verify if a string is a valid bcrypt hash
   * Useful for validation and testing
   * @param hash String to check
   * @returns boolean true if valid bcrypt hash format
   */
  static isValidHash(hash: string): boolean {
    // bcrypt hashes start with $2a$, $2b$, or $2y$ and are 60 characters long
    const bcryptRegex = /^\$2[aby]\$\d{2}\$.{53}$/;
    return bcryptRegex.test(hash);
  }
}

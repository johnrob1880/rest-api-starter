import { eq } from 'drizzle-orm';
import { db } from '@config/database';
import { users } from '../database/schema';
import { IUserRepository } from '../../domain/IUserRepository';
import { User } from '../../domain/aggregates/User';
import { Email } from '../../domain/value-objects/Email';
import { Result } from '@shared/types';
import { Logger } from '@shared/infrastructure/logging/Logger';

/**
 * UserRepository Implementation
 * Drizzle ORM adapter for User persistence
 *
 * Responsibilities:
 * - Map between User aggregate and database schema
 * - Handle database operations for User
 * - Reconstitute User aggregates from database rows
 */
export class UserRepository implements IUserRepository {
  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const result = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);

      if (result.length === 0) {
        return null;
      }

      return this.toDomain(result[0]);
    } catch (error) {
      Logger.error('Error finding user by email', {
        email,
        error: (error as Error).message,
      });
      throw error;
    }
  }

  /**
   * Find user by ID
   */
  async findById(userId: string): Promise<User | null> {
    try {
      const result = await db.select().from(users).where(eq(users.userId, userId)).limit(1);

      if (result.length === 0) {
        return null;
      }

      return this.toDomain(result[0]);
    } catch (error) {
      Logger.error('Error finding user by ID', {
        userId,
        error: (error as Error).message,
      });
      throw error;
    }
  }

  /**
   * Save user (create or update)
   */
  async save(user: User): Promise<User> {
    try {
      const data = {
        userId: user.getUserId(),
        email: user.getEmailValue(),
        passwordHash: user.getPasswordHash(),
        createdAt: user.getCreatedAt(),
        updatedAt: user.getUpdatedAt(),
        lastLoginAt: user.getLastLoginAt(),
      };

      // Check if user exists
      const existing = await this.findById(user.getUserId());

      if (existing) {
        // Update existing user
        await db.update(users).set(data).where(eq(users.userId, user.getUserId()));
        Logger.info('User updated', { userId: user.getUserId() });
      } else {
        // Insert new user
        await db.insert(users).values(data);
        Logger.info('User created', { userId: user.getUserId(), email: user.getEmailValue() });
      }

      return user;
    } catch (error) {
      Logger.error('Error saving user', {
        userId: user.getUserId(),
        error: (error as Error).message,
      });
      throw error;
    }
  }

  /**
   * Check if user exists by email
   */
  async existsByEmail(email: string): Promise<boolean> {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const result = await db
        .select({ userId: users.userId })
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

      return result.length > 0;
    } catch (error) {
      Logger.error('Error checking if user exists by email', {
        email,
        error: (error as Error).message,
      });
      throw error;
    }
  }

  /**
   * Delete user
   */
  async delete(userId: string): Promise<void> {
    try {
      await db.delete(users).where(eq(users.userId, userId));
      Logger.info('User deleted', { userId });
    } catch (error) {
      Logger.error('Error deleting user', {
        userId,
        error: (error as Error).message,
      });
      throw error;
    }
  }

  /**
   * Map database row to User aggregate
   */
  private toDomain(row: typeof users.$inferSelect): User {
    const emailResult = Email.create(row.email);

    if (!Result.isOk(emailResult)) {
      throw new Error(`Invalid email in database: ${row.email}`);
    }

    return User.reconstitute(
      row.userId,
      emailResult.data,
      row.passwordHash,
      row.createdAt,
      row.updatedAt,
      row.lastLoginAt
    );
  }
}

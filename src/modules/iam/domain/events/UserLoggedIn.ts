import { DomainEvent } from '@shared/types';
import { randomUUID } from 'crypto';

/**
 * UserLoggedIn Domain Event
 * Emitted when a user successfully authenticates
 *
 * Purpose:
 * - Track login activity for security monitoring
 * - Trigger side effects (e.g., update last login timestamp, log audit event)
 * - Enable analytics on user activity patterns
 */
export class UserLoggedIn implements DomainEvent {
  readonly eventId: string;
  readonly eventType: string = 'UserLoggedIn';
  readonly occurredAt: Date;
  readonly aggregateId: string;
  readonly aggregateType: string = 'User';
  readonly version: number = 1;
  readonly payload: Record<string, unknown>;

  constructor(userId: string, email: string, occurredAt: Date) {
    this.eventId = randomUUID();
    this.occurredAt = occurredAt;
    this.aggregateId = userId;
    this.payload = {
      userId,
      email,
      loggedInAt: occurredAt.toISOString(),
    };
  }

  /**
   * Get user ID from event payload
   */
  getUserId(): string {
    return this.aggregateId;
  }

  /**
   * Get user email from event payload
   */
  getEmail(): string {
    return this.payload.email as string;
  }

  /**
   * Get login timestamp
   */
  getLoggedInAt(): Date {
    return this.occurredAt;
  }
}

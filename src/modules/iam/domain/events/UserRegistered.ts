import { DomainEvent } from '@shared/types';
import { randomUUID } from 'crypto';

/**
 * UserRegistered Domain Event
 * Emitted when a new user successfully registers
 *
 * Purpose:
 * - Notify other bounded contexts of user registration
 * - Trigger side effects (e.g., send welcome email, log audit event)
 * - Enable event sourcing if needed in the future
 */
export class UserRegistered implements DomainEvent {
  readonly eventId: string;
  readonly eventType: string = 'UserRegistered';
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
      registeredAt: occurredAt.toISOString(),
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
   * Get registration timestamp
   */
  getRegisteredAt(): Date {
    return this.occurredAt;
  }
}

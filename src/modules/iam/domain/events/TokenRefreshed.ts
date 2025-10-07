import { DomainEvent } from '@shared/types';
import { randomUUID } from 'crypto';

/**
 * TokenRefreshed Domain Event
 * Emitted when a user successfully refreshes their access token
 *
 * Purpose:
 * - Track token refresh activity for security monitoring
 * - Enable token rotation tracking
 * - Support audit logging for token lifecycle
 */
export class TokenRefreshed implements DomainEvent {
  readonly eventId: string;
  readonly eventType: string = 'TokenRefreshed';
  readonly occurredAt: Date;
  readonly aggregateId: string;
  readonly aggregateType: string = 'User';
  readonly version: number = 1;
  readonly payload: Record<string, unknown>;

  constructor(
    userId: string,
    oldTokenId: string,
    newTokenId: string,
    occurredAt: Date
  ) {
    this.eventId = randomUUID();
    this.occurredAt = occurredAt;
    this.aggregateId = userId;
    this.payload = {
      userId,
      oldTokenId,
      newTokenId,
      refreshedAt: occurredAt.toISOString(),
    };
  }

  /**
   * Get user ID from event payload
   */
  getUserId(): string {
    return this.aggregateId;
  }

  /**
   * Get old refresh token ID
   */
  getOldTokenId(): string {
    return this.payload.oldTokenId as string;
  }

  /**
   * Get new refresh token ID
   */
  getNewTokenId(): string {
    return this.payload.newTokenId as string;
  }

  /**
   * Get refresh timestamp
   */
  getRefreshedAt(): Date {
    return this.occurredAt;
  }
}

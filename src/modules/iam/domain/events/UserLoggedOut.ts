import { DomainEvent } from '@shared/types';
import { randomUUID } from 'crypto';

/**
 * UserLoggedOut Domain Event
 * Emitted when a user explicitly logs out
 *
 * Purpose:
 * - Track logout activity for security monitoring
 * - Trigger token revocation side effects
 * - Enable audit logging
 * - Analytics on session duration patterns
 */
export class UserLoggedOut implements DomainEvent {
  readonly eventId: string;
  readonly eventType: string = 'UserLoggedOut';
  readonly occurredAt: Date;
  readonly aggregateId: string;
  readonly aggregateType: string = 'User';
  readonly version: number = 1;
  readonly payload: Record<string, unknown>;

  constructor(
    userId: string,
    logoutAt: Date,
    revokedTokenCount: number
  ) {
    this.eventId = randomUUID();
    this.occurredAt = logoutAt;
    this.aggregateId = userId;
    this.payload = {
      userId,
      logoutAt: logoutAt.toISOString(),
      revokedTokenCount,
    };
  }

  /**
   * Get user ID from event payload
   */
  getUserId(): string {
    return this.aggregateId;
  }

  /**
   * Get logout timestamp
   */
  getLogoutAt(): Date {
    return this.occurredAt;
  }

  /**
   * Get number of tokens revoked during logout
   */
  getRevokedTokenCount(): number {
    return this.payload.revokedTokenCount as number;
  }
}

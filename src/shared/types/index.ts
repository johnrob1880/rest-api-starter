/**
 * Shared types and interfaces used across the application
 */

/**
 * Generic Result type for error handling
 * Represents either success or failure
 */
export type Result<T, E = Error> =
  | { success: true; data: T }
  | { success: false; error: E };

/**
 * Helper functions for Result type
 */
export const Result = {
  ok<T>(data: T): Result<T, never> {
    return { success: true, data };
  },

  err<E>(error: E): Result<never, E> {
    return { success: false, error };
  },

  isOk<T, E>(result: Result<T, E>): result is { success: true; data: T } {
    return result.success;
  },

  isErr<T, E>(result: Result<T, E>): result is { success: false; error: E } {
    return !result.success;
  },
};

/**
 * Paginated response metadata
 */
export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/**
 * Paginated response wrapper
 */
export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
  _links?: Record<string, { href: string }>;
}

/**
 * Domain Event base interface
 */
export interface DomainEvent {
  eventId: string;
  eventType: string;
  occurredAt: Date;
  aggregateId: string;
  aggregateType: string;
  version: number;
  payload: Record<string, unknown>;
}

/**
 * Command base interface (CQRS)
 */
export interface Command {
  commandId: string;
  commandType: string;
  timestamp: Date;
}

/**
 * Query base interface (CQRS)
 */
export interface Query {
  queryId: string;
  queryType: string;
  timestamp: Date;
}

/**
 * Repository interface (for DDD repositories)
 */
export interface Repository<T, ID> {
  findById(id: ID): Promise<T | null>;
  save(entity: T): Promise<T>;
  delete(id: ID): Promise<void>;
}

/**
 * Value Object base class
 */
export abstract class ValueObject<T> {
  protected readonly value: T;

  constructor(value: T) {
    this.value = value;
    this.validate(value);
  }

  protected abstract validate(value: T): void;

  getValue(): T {
    return this.value;
  }

  equals(other: ValueObject<T>): boolean {
    if (other === null || other === undefined) {
      return false;
    }
    return JSON.stringify(this.value) === JSON.stringify(other.value);
  }
}

/**
 * Entity base class
 */
export abstract class Entity<ID> {
  protected readonly id: ID;

  constructor(id: ID) {
    this.id = id;
  }

  getId(): ID {
    return this.id;
  }

  equals(other: Entity<ID>): boolean {
    if (other === null || other === undefined) {
      return false;
    }
    return this.id === other.id;
  }
}

/**
 * Aggregate Root base class
 */
export abstract class AggregateRoot<ID> extends Entity<ID> {
  private domainEvents: DomainEvent[] = [];

  protected addDomainEvent(event: DomainEvent): void {
    this.domainEvents.push(event);
  }

  public getDomainEvents(): DomainEvent[] {
    return [...this.domainEvents];
  }

  public clearDomainEvents(): void {
    this.domainEvents = [];
  }
}

/**
 * Use case interface (application layer)
 */
export interface UseCase<TRequest, TResponse> {
  execute(request: TRequest): Promise<TResponse>;
}

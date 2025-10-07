import { DomainEvent } from '@shared/types';
import { Logger } from '@shared/infrastructure/logging/Logger';

/**
 * Event Handler Function Type
 */
type EventHandler = (event: DomainEvent) => void | Promise<void>;

/**
 * EventPublisher
 * In-memory event bus for domain events (MVP implementation)
 *
 * Purpose:
 * - Publish domain events to registered handlers
 * - Enable decoupled communication between aggregates
 * - Support event-driven architecture
 *
 * Future Enhancements:
 * - Replace with message broker (RabbitMQ, Kafka) for production
 * - Add event persistence for event sourcing
 * - Add retry logic and dead letter queue
 */
export class EventPublisher {
  private static handlers: Map<string, EventHandler[]> = new Map();

  /**
   * Register an event handler for a specific event type
   * @param eventType Event type to listen for
   * @param handler Handler function
   */
  static subscribe(eventType: string, handler: EventHandler): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }

    this.handlers.get(eventType)!.push(handler);
    Logger.debug('Event handler registered', { eventType });
  }

  /**
   * Publish a domain event to all registered handlers
   * @param event Domain event to publish
   */
  static async publish(event: DomainEvent): Promise<void> {
    Logger.info('Publishing domain event', {
      eventType: event.eventType,
      eventId: event.eventId,
      aggregateId: event.aggregateId,
    });

    const handlers = this.handlers.get(event.eventType) || [];

    if (handlers.length === 0) {
      Logger.warn('No handlers registered for event type', {
        eventType: event.eventType,
      });
      return;
    }

    // Execute all handlers (in parallel for MVP, can be changed to sequential if needed)
    const promises = handlers.map(async (handler) => {
      try {
        await handler(event);
        Logger.debug('Event handler executed successfully', {
          eventType: event.eventType,
          eventId: event.eventId,
        });
      } catch (error) {
        Logger.error('Error executing event handler', {
          eventType: event.eventType,
          eventId: event.eventId,
          error: (error as Error).message,
        });
        // Don't throw - we don't want one handler failure to break others
      }
    });

    await Promise.all(promises);
  }

  /**
   * Publish multiple domain events
   * @param events Array of domain events
   */
  static async publishAll(events: DomainEvent[]): Promise<void> {
    for (const event of events) {
      await this.publish(event);
    }
  }

  /**
   * Clear all registered handlers (useful for testing)
   */
  static clearHandlers(): void {
    this.handlers.clear();
    Logger.debug('All event handlers cleared');
  }

  /**
   * Get count of registered handlers for an event type
   * @param eventType Event type
   * @returns Number of handlers
   */
  static getHandlerCount(eventType: string): number {
    return this.handlers.get(eventType)?.length || 0;
  }
}

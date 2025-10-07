import { Request, Response, NextFunction } from 'express';
import { Logger } from '../logging/Logger';
import { randomUUID } from 'crypto';

/**
 * Request logging middleware
 *
 * Logs all HTTP requests with:
 * - Correlation ID for request tracing
 * - HTTP method, path, status code
 * - Response time
 * - User agent
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();

  // Generate correlation ID for this request
  const correlationId = randomUUID();
  req.headers['x-correlation-id'] = correlationId;

  // Add correlation ID to response headers
  res.setHeader('x-correlation-id', correlationId);

  // Log request
  Logger.info('Incoming request', {
    correlationId,
    method: req.method,
    path: req.path,
    query: req.query,
    userAgent: req.get('user-agent'),
    ip: req.ip,
  });

  // Capture response
  const originalSend = res.send;
  res.send = function (data): Response {
    const duration = Date.now() - startTime;

    // Log response
    Logger.info('Request completed', {
      correlationId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: duration,
    });

    return originalSend.call(this, data);
  };

  next();
}

/**
 * Extract correlation ID from request headers or generate a new one
 */
export function getCorrelationId(req: Request): string {
  return (req.headers['x-correlation-id'] as string) || randomUUID();
}

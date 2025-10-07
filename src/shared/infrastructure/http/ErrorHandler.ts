import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Logger } from '@shared/infrastructure/logging/Logger';

/**
 * RFC 7807 Problem Details for HTTP APIs
 * Standard error response format
 */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[]>;
  [key: string]: unknown;
}

/**
 * Application-specific error classes
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly title: string,
    message: string,
    public readonly type: string = 'about:blank'
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(
    message: string,
    public readonly errors?: Record<string, string[]>
  ) {
    super(400, 'Validation Error', message, '/errors/validation-error');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(401, 'Unauthorized', message, '/errors/unauthorized');
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Access forbidden') {
    super(403, 'Forbidden', message, '/errors/forbidden');
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(404, 'Not Found', message, '/errors/not-found');
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, 'Conflict', message, '/errors/conflict');
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(
    message: string = 'Service temporarily unavailable',
    public readonly retryAfter?: number
  ) {
    super(503, 'Service Unavailable', message, '/errors/service-unavailable');
  }
}

export class DatabaseUnavailableError extends ServiceUnavailableError {
  constructor(message: string = 'Database connection unavailable') {
    super(message, 60); // Retry after 60 seconds
  }
}

/**
 * Check if error is a database connection error
 */
function isDatabaseError(err: Error): boolean {
  const errorMessage = err.message.toLowerCase();
  const errorCode = (err as any).code;

  // PostgreSQL connection errors
  const pgConnectionErrors = ['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'ECONNRESET'];
  if (pgConnectionErrors.includes(errorCode)) {
    return true;
  }

  // Common database error messages
  const dbErrorPatterns = [
    'connection',
    'database',
    'econnrefused',
    'connect timeout',
    'connection terminated',
    'server closed the connection',
    'no pg_hba.conf entry',
  ];

  return dbErrorPatterns.some((pattern) => errorMessage.includes(pattern));
}

/**
 * Convert Zod validation errors to Problem Details format
 */
function zodErrorToProblemDetails(error: ZodError, req: Request): ProblemDetails {
  const errors: Record<string, string[]> = {};

  error.errors.forEach((err) => {
    const path = err.path.join('.');
    if (!errors[path]) {
      errors[path] = [];
    }
    errors[path].push(err.message);
  });

  return {
    type: '/errors/validation-error',
    title: 'Validation Error',
    status: 400,
    detail: 'The request contains invalid or missing fields',
    instance: req.originalUrl,
    errors,
  };
}

/**
 * Convert AppError to Problem Details format
 */
function appErrorToProblemDetails(error: AppError, req: Request): ProblemDetails {
  const problem: ProblemDetails = {
    type: error.type,
    title: error.title,
    status: error.statusCode,
    detail: error.message,
    instance: req.originalUrl,
  };

  if (error instanceof ValidationError && error.errors) {
    problem.errors = error.errors;
  }

  return problem;
}

/**
 * Global error handler middleware
 * Converts errors to RFC 7807 Problem Details format
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void {
  // Log error with context
  Logger.error('Request error', {
    error: err.message,
    stack: err.stack,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
  });

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const problem = zodErrorToProblemDetails(err, req);
    res.status(problem.status).json(problem);
    return;
  }

  // Handle application errors
  if (err instanceof AppError) {
    const problem = appErrorToProblemDetails(err, req);

    // Add Retry-After header for service unavailable errors
    if (err instanceof ServiceUnavailableError && err.retryAfter) {
      res.setHeader('Retry-After', err.retryAfter.toString());
    }

    res.status(problem.status).json(problem);
    return;
  }

  // Handle PostgreSQL/database connection errors
  if (isDatabaseError(err)) {
    const problem: ProblemDetails = {
      type: '/errors/service-unavailable',
      title: 'Service Unavailable',
      status: 503,
      detail: 'Database connection is temporarily unavailable. Please try again later.',
      instance: req.originalUrl,
    };

    res.setHeader('Retry-After', '60'); // Retry after 60 seconds
    res.status(503).json(problem);
    return;
  }

  // Handle unknown errors
  const problem: ProblemDetails = {
    type: 'about:blank',
    title: 'Internal Server Error',
    status: 500,
    detail: 'An unexpected error occurred',
    instance: req.originalUrl,
  };

  res.status(500).json(problem);
}

/**
 * 404 Not Found handler
 */
export function notFoundHandler(req: Request, res: Response): void {
  const problem: ProblemDetails = {
    type: '/errors/not-found',
    title: 'Not Found',
    status: 404,
    detail: `Cannot ${req.method} ${req.originalUrl}`,
    instance: req.originalUrl,
  };

  res.status(404).json(problem);
}

/**
 * Async handler wrapper to catch promise rejections
 */
export function asyncHandler<T>(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<T>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

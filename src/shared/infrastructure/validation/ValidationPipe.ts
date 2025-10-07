import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '@shared/infrastructure/http/ErrorHandler';

/**
 * Validation target in the request
 */
export type ValidationTarget = 'body' | 'query' | 'params';

/**
 * Zod-based validation pipe for Express
 * Validates request data against Zod schemas
 */
export class ValidationPipe {
  /**
   * Create validation middleware for a specific target
   */
  static validate(schema: ZodSchema, target: ValidationTarget = 'body') {
    return (req: Request, res: Response, next: NextFunction): void => {
      try {
        const data = req[target];
        const validated = schema.parse(data);

        // Replace request data with validated and sanitized data
        req[target] = validated;

        next();
      } catch (error) {
        if (error instanceof ZodError) {
          // Convert Zod error to ValidationError with structured format
          const errors: Record<string, string[]> = {};

          error.errors.forEach((err) => {
            const path = err.path.join('.');
            if (!errors[path]) {
              errors[path] = [];
            }
            errors[path].push(err.message);
          });

          next(new ValidationError('Validation failed', errors));
        } else {
          next(error);
        }
      }
    };
  }

  /**
   * Validate request body
   */
  static validateBody(schema: ZodSchema) {
    return ValidationPipe.validate(schema, 'body');
  }

  /**
   * Validate query parameters
   */
  static validateQuery(schema: ZodSchema) {
    return ValidationPipe.validate(schema, 'query');
  }

  /**
   * Validate route parameters
   */
  static validateParams(schema: ZodSchema) {
    return ValidationPipe.validate(schema, 'params');
  }
}

import winston from 'winston';
import { appConfig } from '@config/app';

/**
 * Centralized Logger using Winston
 * Provides structured logging with contextual metadata
 */

const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...metadata }) => {
    let msg = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(metadata).length > 0) {
      msg += ` ${JSON.stringify(metadata)}`;
    }
    return msg;
  })
);

const logger = winston.createLogger({
  level: appConfig.logging.level,
  format: logFormat,
  defaultMeta: { service: 'rest-api-starter' },
  transports: [
    // Write all logs with importance level of `error` or less to `error.log`
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    // Write all logs with importance level of `info` or less to `combined.log`
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

// If not in production, log to console with pretty format
if (appConfig.env !== 'production') {
  logger.add(
    new winston.transports.Console({
      format: consoleFormat,
    })
  );
} else {
  logger.add(
    new winston.transports.Console({
      format: logFormat,
    })
  );
}

/**
 * Logger wrapper with typed methods
 */
export class Logger {
  static info(message: string, metadata?: Record<string, unknown>): void {
    logger.info(message, metadata);
  }

  static warn(message: string, metadata?: Record<string, unknown>): void {
    logger.warn(message, metadata);
  }

  static error(message: string, metadata?: Record<string, unknown>): void {
    logger.error(message, metadata);
  }

  static debug(message: string, metadata?: Record<string, unknown>): void {
    logger.debug(message, metadata);
  }

  static http(message: string, metadata?: Record<string, unknown>): void {
    logger.http(message, metadata);
  }
}

/**
 * Application Configuration
 * Centralized application settings
 */

export const appConfig = {
  /**
   * Server port
   */
  port: parseInt(process.env.PORT || '3000', 10),

  /**
   * Node environment
   */
  env: process.env.NODE_ENV || 'development',

  /**
   * API version prefix
   */
  apiVersion: 'v1',

  /**
   * API base path
   */
  apiBasePath: '/v1',

  /**
   * CORS settings
   */
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true,
  },

  /**
   * Rate limiting settings for authentication endpoints
   */
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 attempts per window
    message: 'Too many authentication attempts, please try again later',
  },

  /**
   * Password validation rules
   */
  password: {
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
  },

  /**
   * bcrypt cost factor
   */
  bcryptRounds: 10,

  /**
   * Logging configuration
   */
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'json',
  },
};

/**
 * Check if running in production
 */
export const isProduction = (): boolean => appConfig.env === 'production';

/**
 * Check if running in development
 */
export const isDevelopment = (): boolean => appConfig.env === 'development';

/**
 * Check if running in test
 */
export const isTest = (): boolean => appConfig.env === 'test';

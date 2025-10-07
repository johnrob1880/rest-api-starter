import rateLimit from 'express-rate-limit';

/**
 * Rate Limiting Middleware
 *
 * Protects authentication endpoints from brute force attacks.
 * Limits to 5 login attempts per IP address per 15-minute window.
 */

/**
 * Rate limit configuration for login endpoint
 * 5 attempts per IP per 15 minutes
 */
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs
  message: {
    type: 'https://api.example.com/errors/rate-limit-exceeded',
    title: 'Rate Limit Exceeded',
    status: 429,
    detail: 'Too many login attempts. Please try again in 15 minutes.',
  },
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  skipSuccessfulRequests: false, // Count successful requests towards limit
  skipFailedRequests: false, // Count failed requests towards limit
});

/**
 * Rate limit configuration for registration endpoint
 * 3 attempts per IP per hour (stricter than login)
 */
export const registrationRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // Limit each IP to 3 requests per hour
  message: {
    type: 'https://api.example.com/errors/rate-limit-exceeded',
    title: 'Rate Limit Exceeded',
    status: 429,
    detail: 'Too many registration attempts. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

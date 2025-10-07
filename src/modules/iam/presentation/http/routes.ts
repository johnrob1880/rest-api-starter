import { Router } from 'express';
import { RegistrationController } from './controllers/RegistrationController';
import { AuthenticationController } from './controllers/AuthenticationController';
import { UserController } from './controllers/UserController';
import { ValidationPipe } from '@shared/infrastructure/validation/ValidationPipe';
import { RegisterRequestSchema } from './dtos/RegisterRequest';
import { LoginRequestSchema } from './dtos/LoginRequest';
import { RefreshRequestSchema } from './dtos/RefreshRequest';
import { loginRateLimiter } from './middleware/RateLimitMiddleware';
import { AuthMiddleware } from './middleware/AuthMiddleware';
import { JwtService } from '../../infrastructure/services/JwtService';
import { RevokedTokenRepository } from '../../infrastructure/persistence/RevokedTokenRepository';
import { UserRepository } from '../../infrastructure/persistence/UserRepository';

/**
 * IAM Module Routes
 * Configures all routes for the IAM module
 *
 * User Routes:
 * - POST /users/register - User registration
 * - GET /users/me - Get current user profile (requires authentication)
 *
 * Auth Routes:
 * - POST /auth/login - User login
 * - POST /auth/refresh - Refresh access token
 * - POST /auth/logout - Logout and revoke tokens (requires authentication)
 */

const router = Router();

// Initialize repositories and services
const userRepository = new UserRepository();
const revokedTokenRepository = new RevokedTokenRepository();
const jwtService = new JwtService();

// Initialize middleware
const authMiddleware = new AuthMiddleware(jwtService, revokedTokenRepository);

// Initialize controllers
const registrationController = new RegistrationController();
const authenticationController = new AuthenticationController();
const userController = new UserController(userRepository);

// ===== User Registration Routes =====

/**
 * POST /users/register
 * Register a new user account
 */
router.post(
  '/users/register',
  ValidationPipe.validateBody(RegisterRequestSchema),
  registrationController.register.bind(registrationController)
);

// ===== Authentication Routes =====

/**
 * POST /auth/login
 * Authenticate user and receive JWT tokens
 * Rate limited to 5 attempts per IP per 15 minutes
 */
router.post(
  '/auth/login',
  loginRateLimiter,
  ValidationPipe.validateBody(LoginRequestSchema),
  authenticationController.login.bind(authenticationController)
);

/**
 * POST /auth/refresh
 * Refresh access token using refresh token (with token rotation)
 */
router.post(
  '/auth/refresh',
  ValidationPipe.validateBody(RefreshRequestSchema),
  authenticationController.refresh.bind(authenticationController)
);

/**
 * POST /auth/logout
 * Logout user and revoke all tokens
 * Requires valid JWT access token
 */
router.post(
  '/auth/logout',
  authMiddleware.authenticate,
  authenticationController.logout.bind(authenticationController)
);

// ===== User Profile Routes =====

/**
 * GET /users/me
 * Get authenticated user's profile
 * Requires valid JWT access token
 */
router.get('/users/me', authMiddleware.authenticate, userController.getProfile.bind(userController));

export default router;

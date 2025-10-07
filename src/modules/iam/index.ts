/**
 * IAM Module Public Facade
 * Exposes only the public API of the IAM module
 *
 * Following Modular Architecture principles:
 * - Other modules should ONLY import from this facade
 * - Internal implementation details are not exported
 * - Ensures loose coupling between modules
 *
 * Current Exports (Phase 5 - Protected Resource Access):
 * - Registration and authentication routes
 * - User domain types (for inter-module communication)
 * - Login functionality
 * - AuthMiddleware for protecting routes
 */

// ===== HTTP Routes =====
export { default as iamRoutes } from './presentation/http/routes';

// ===== Middleware (for protecting routes in other modules) =====
export { AuthMiddleware } from './presentation/http/middleware/AuthMiddleware';
export type { AuthenticatedRequest } from './presentation/http/middleware/AuthMiddleware';

// ===== Domain Types (for inter-module communication) =====
export { User, UserDTO } from './domain/aggregates/User';
export { Email } from './domain/value-objects/Email';
export { RefreshToken } from './domain/entities/RefreshToken';

// ===== Domain Events (for event-driven integration) =====
export { UserRegistered } from './domain/events/UserRegistered';
export { UserLoggedIn } from './domain/events/UserLoggedIn';

// ===== Application Commands (for command-driven integration) =====
export { RegisterUserCommand } from './application/commands/RegisterUser';
export { LoginUser } from './application/commands/LoginUser';

// ===== Future Exports (to be added in subsequent phases) =====
// export { RefreshTokenCommand } from './application/commands/RefreshToken';
// export { LogoutCommand } from './application/commands/Logout';

/**
 * Note: Internal implementation details are NOT exported:
 * - Repositories (UserRepository, RefreshTokenRepository)
 * - Services (PasswordService, JwtService, EventPublisher)
 * - Command Handlers
 * - Controllers (internal to routes)
 *
 * This ensures:
 * - Encapsulation of implementation details
 * - Flexibility to refactor internal code without breaking other modules
 * - Clear boundaries between modules
 */

# IAM Module Architecture

**Date**: 2025-10-07
**Module**: Identity and Access Management (IAM)
**Bounded Context**: User Authentication and Authorization

## Overview

The IAM module implements JWT-based authentication for the REST API starter. It follows Domain-Driven Design (DDD) principles with clean architecture, CQRS pattern, and REST Level 3 (HATEOAS) compliance.

## Domain Glossary (Ubiquitous Language)

### Core Concepts

**User**
A person who has registered an account in the system. The User is the aggregate root that controls all authentication and authorization concerns. Users are identified by a unique UUID and email address.

**Email**
A unique identifier for a User, validated according to RFC 5322 format. Email addresses are normalized to lowercase and used for authentication. Each email can only be associated with one user account.

**Password**
A secret credential used to authenticate a User. Passwords must meet complexity requirements (minimum 8 characters, uppercase, lowercase, number, special character) and are stored as bcrypt hashes with cost factor 10.

**Authentication**
The process of verifying a User's identity using their email and password credentials. Successful authentication results in the issuance of JWT tokens.

**Registration**
The process of creating a new User account with email and password. Registration validates email uniqueness, password complexity, and creates the user record in the database.

### Token Management

**Access Token**
A short-lived JWT token (15 minutes expiration) that grants access to protected API resources. Access tokens contain user claims (userId, email) and a unique JWT ID (jti) for revocation tracking.

**Refresh Token**
A long-lived token (7 days expiration) that can be exchanged for a new access token without re-authentication. Refresh tokens are stored as SHA-256 hashes in the database and support token rotation for enhanced security.

**JWT ID (jti)**
A unique identifier embedded in JWT tokens (both access and refresh). The jti enables token revocation by tracking revoked token IDs until their natural expiration.

**Token Revocation**
The process of invalidating a token before its natural expiration. Used during logout to prevent further use of compromised tokens. Revoked token JTIs are stored in the database.

**Token Rotation**
A security practice where refresh tokens are replaced with new ones each time they're used. The old refresh token is revoked to prevent replay attacks.

### Security Operations

**Login**
The process where a registered user provides credentials (email + password) to obtain JWT tokens. Successful login issues both access and refresh tokens and updates the user's last login timestamp.

**Logout**
The process where a user explicitly terminates their session by revoking their tokens. Logout adds the access token's jti to the revocation list and revokes all refresh tokens for the user.

**Token Refresh**
The process of exchanging a valid refresh token for a new access token (and new refresh token via rotation). Allows users to maintain sessions without frequent re-authentication.

**Protected Resource**
An API endpoint that requires authentication. Access is granted only when a valid, non-revoked access token is provided in the Authorization header.

### Domain Events

**UserRegistered**
Emitted when a new user account is created. Contains userId, email, and registration timestamp. Enables future integrations like welcome emails or audit logging.

**UserLoggedIn**
Emitted when a user successfully authenticates. Contains userId, email, login timestamp, and optional IP address. Used for security monitoring and analytics.

**TokenRefreshed**
Emitted when a refresh token is successfully used to obtain new tokens. Contains userId, old token ID, and new token ID. Supports audit trails for token usage.

**UserLoggedOut**
Emitted when a user explicitly logs out. Contains userId, logout timestamp, and count of revoked tokens. Used for security auditing.

## Architecture Layers

### Domain Layer

The domain layer contains the core business logic and is framework-agnostic.

**Aggregates**:
- **User**: Aggregate root managing user identity, credentials, and authentication lifecycle

**Value Objects**:
- **Email**: Encapsulates email validation and normalization
- **Password**: Encapsulates password complexity validation and hashing logic

**Entities**:
- **RefreshToken**: Represents a long-lived refresh token with expiration and revocation state
- **RevokedToken**: Represents a revoked JWT token tracked until expiration

**Domain Events**:
- UserRegistered, UserLoggedIn, UserLoggedOut, TokenRefreshed

**Invariants**:
1. Email must be unique across all users
2. Email must be valid RFC 5322 format
3. Password must meet complexity requirements
4. Passwords must be stored as bcrypt hashes
5. User IDs are immutable after creation
6. Email is immutable after creation (no email changes in MVP)

### Application Layer (CQRS)

The application layer orchestrates domain logic through commands and queries.

**Commands** (Write Operations):
- **RegisterUser**: Creates a new user account
- **LoginUser**: Authenticates user and issues JWT tokens
- **RefreshToken**: Exchanges refresh token for new access token
- **LogoutUser**: Revokes user's tokens and terminates session

**Queries** (Read Operations):
- **GetUserProfile**: Retrieves authenticated user's profile information

**Command/Query Handlers**:
- Validate business rules
- Coordinate domain aggregates
- Emit domain events
- Return results or errors

### Infrastructure Layer

The infrastructure layer handles technical concerns and external dependencies.

**Persistence**:
- **UserRepository**: CRUD operations for User aggregate using Drizzle ORM
- **RefreshTokenRepository**: Manages refresh token storage and retrieval
- **RevokedTokenRepository**: Tracks revoked token JTIs

**Services**:
- **JwtService**: Signs and verifies JWT tokens, generates JTI
- **PasswordService**: Hashes passwords with bcrypt and compares hashes
- **EventPublisher**: Publishes domain events to event bus (in-memory for MVP)

**Database Schema**:
- `users`: userId, email, passwordHash, createdAt, updatedAt, lastLoginAt
- `refresh_tokens`: tokenId, userId, tokenHash, expiresAt, isRevoked
- `revoked_tokens`: tokenId, jti, revokedAt, expiresAt

**Jobs**:
- **TokenCleanupJob**: Periodically removes expired tokens from database

### Presentation Layer

The presentation layer exposes HTTP/REST API endpoints.

**Controllers**:
- **RegistrationController**: Handles user registration (POST /v1/users/register)
- **AuthenticationController**: Handles login, refresh, logout (POST /v1/auth/*)
- **UserController**: Handles protected endpoints (GET /v1/users/me)

**DTOs** (Data Transfer Objects):
- **RegisterRequest**: Validates registration input with Zod
- **LoginRequest**: Validates login credentials with Zod
- **UserResponse**: Formats user data with HATEOAS links

**Middleware**:
- **AuthMiddleware**: Verifies JWT tokens and attaches user context to requests
- **RateLimitMiddleware**: Prevents brute force attacks (5 attempts per 15 minutes)

**OpenAPI Specification**:
- Complete API documentation at `/api-docs`
- Request/response schemas with HATEOAS links
- Error schemas in RFC 7807 format

## Module Boundaries

### Public Facade

The IAM module exposes a public facade at `src/modules/iam/index.ts`. Only the following are exported:

- **AuthMiddleware**: For protecting endpoints in other modules
- **User types**: For cross-module integration
- **Domain events**: For event-driven architecture

All internal components (repositories, services, controllers) are private to the module.

### Cross-Module Communication

Future modules communicate with IAM through:
1. **Public Facade**: Import AuthMiddleware to protect endpoints
2. **Domain Events**: Subscribe to UserRegistered, UserLoggedIn events
3. **Shared Contracts**: Use common JWT token format

IAM does not depend on other modules (no circular dependencies).

## Security Considerations

### Password Security
- Passwords validated for complexity (8+ chars, mixed case, numbers, special chars)
- Bcrypt hashing with cost factor 10 (~100ms hash time)
- No password reset in MVP (future feature)

### Token Security
- Short-lived access tokens (15 minutes) limit theft exposure
- Refresh tokens stored as SHA-256 hashes (never plain text)
- Token rotation prevents refresh token replay attacks
- JTI-based revocation enables immediate token invalidation
- Rate limiting prevents brute force authentication attacks

### Database Security
- Connection string in environment variables (not code)
- Prepared statements via Drizzle ORM (prevents SQL injection)
- Unique indexes enforce email uniqueness at database level
- Foreign key cascade delete ensures orphaned token cleanup

## Performance Characteristics

### Latency Targets
- Registration: <500ms p95
- Login: <300ms p95
- Protected endpoint access: <200ms p95
- Token refresh: <200ms p95

### Scalability
- Stateless authentication (JWT tokens)
- Database connection pooling (10-20 connections)
- Async/await for non-blocking I/O
- Token cleanup job prevents unbounded database growth

## Extension Points

### Future Features
- **Email Verification**: Confirm email before account activation
- **Password Reset**: Forgot password flow with email links
- **Multi-Factor Authentication (MFA)**: TOTP-based 2FA
- **Social Login**: OAuth2 providers (Google, GitHub)
- **Role-Based Access Control (RBAC)**: User roles and permissions
- **Account Deletion**: Soft delete or hard delete with cascade
- **Session Management**: Multiple concurrent sessions per user

### Event Handlers
Domain events enable future integrations:
- **UserRegistered** → Send welcome email, create user profile in CRM
- **UserLoggedIn** → Security monitoring, analytics, suspicious login detection
- **UserLoggedOut** → Audit logging, session analytics

## References

### Internal Documentation
- [Feature Specification](../../specs/master/spec.md)
- [Data Model](../../specs/master/data-model.md)
- [API Contracts](../../specs/master/contracts/iam-openapi.yaml)
- [Implementation Plan](../../specs/master/plan.md)

### External Standards
- [RFC 7807: Problem Details for HTTP APIs](https://tools.ietf.org/html/rfc7807)
- [RFC 5322: Email Address Format](https://tools.ietf.org/html/rfc5322)
- [RFC 7519: JSON Web Token (JWT)](https://tools.ietf.org/html/rfc7519)
- [Richardson Maturity Model: REST Level 3 (HATEOAS)](https://martinfowler.com/articles/richardsonMaturityModel.html)

### Design Patterns
- Domain-Driven Design (DDD)
- Command Query Responsibility Segregation (CQRS)
- Clean Architecture / Hexagonal Architecture
- Repository Pattern
- Event-Driven Architecture

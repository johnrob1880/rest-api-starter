# Feature Specification: REST API Starter with IAM Module

**Feature Branch**: `001-starter-api-iam`
**Created**: 2025-10-07
**Status**: Draft
**Input**: User description: "I would like to build a starter REST API to be used as a foundation for future features. There will be only one module for IAM using JWT authentication."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - User Registration and Account Creation (Priority: P1)

New users can register for an account by providing their credentials, enabling them to access the API system.

**Why this priority**: Registration is the foundation of the IAM system. Without user accounts, no other authentication flows are possible. This is the minimal viable product for the IAM module.

**Independent Test**: Can be fully tested by making a POST request to `/v1/users/register` with valid credentials (email, password) and verifying that a user account is created and stored in the system.

**Acceptance Scenarios**:

1. **Given** no user account exists, **When** a user provides valid email and password, **Then** a new account is created with hashed password and a 201 response with hypermedia links is returned
2. **Given** a user account already exists with email "user@example.com", **When** another registration attempt uses the same email, **Then** a 409 Conflict error is returned with appropriate error details
3. **Given** a registration request with invalid email format, **When** the request is submitted, **Then** a 400 Bad Request error is returned with field-level validation errors
4. **Given** a registration request with weak password (less than 8 characters), **When** the request is submitted, **Then** a 400 Bad Request error is returned explaining password requirements

---

### User Story 2 - User Authentication and JWT Token Issuance (Priority: P1)

Registered users can authenticate with their credentials and receive a JWT token to access protected resources.

**Why this priority**: Authentication is essential to make the IAM system functional. Users must be able to log in and receive tokens to access the API. This completes the core authentication loop with User Story 1.

**Independent Test**: Can be fully tested by making a POST request to `/v1/auth/login` with valid credentials and verifying that a JWT token is returned. The token can then be decoded to verify claims.

**Acceptance Scenarios**:

1. **Given** a registered user with valid credentials, **When** the user submits email and password to login endpoint, **Then** a JWT access token and refresh token are returned with 200 status and hypermedia links
2. **Given** a login request with incorrect password, **When** the request is submitted, **Then** a 401 Unauthorized error is returned without revealing whether the email exists
3. **Given** a login request for a non-existent email, **When** the request is submitted, **Then** a 401 Unauthorized error is returned without revealing that the email doesn't exist
4. **Given** a valid JWT token, **When** the token is decoded, **Then** it contains user ID, email, issued-at, and expiration claims

---

### User Story 3 - Protected Resource Access with JWT Verification (Priority: P1)

API consumers can access protected endpoints by providing a valid JWT token in the Authorization header, enabling secure access control.

**Why this priority**: Token verification is the final piece of the core authentication flow. Without it, issued tokens have no purpose. This completes the MVP authentication system.

**Independent Test**: Can be fully tested by creating a protected endpoint (e.g., `/v1/users/me`), making a request with a valid JWT token in the Authorization header, and verifying that the user's information is returned. Test with invalid/expired tokens to verify rejection.

**Acceptance Scenarios**:

1. **Given** a valid JWT token in Authorization header, **When** a request is made to a protected endpoint, **Then** the request is processed and user context is available
2. **Given** an expired JWT token, **When** a request is made to a protected endpoint, **Then** a 401 Unauthorized error is returned with appropriate error message
3. **Given** a malformed or invalid JWT token, **When** a request is made to a protected endpoint, **Then** a 401 Unauthorized error is returned
4. **Given** no Authorization header, **When** a request is made to a protected endpoint, **Then** a 401 Unauthorized error is returned
5. **Given** a valid JWT token, **When** accessing `/v1/users/me`, **Then** the authenticated user's profile information is returned with hypermedia links

---

### User Story 4 - JWT Token Refresh (Priority: P2)

Users can refresh their access tokens using a refresh token without re-entering credentials, providing a seamless authentication experience.

**Why this priority**: Token refresh improves user experience by allowing long-lived sessions without compromising security (short-lived access tokens). This is important but not essential for MVP.

**Independent Test**: Can be fully tested by logging in to receive both access and refresh tokens, waiting for access token to expire (or using a short expiration for testing), then making a POST request to `/v1/auth/refresh` with the refresh token to receive a new access token.

**Acceptance Scenarios**:

1. **Given** a valid refresh token, **When** the token is submitted to refresh endpoint, **Then** a new access token is issued with 200 status
2. **Given** an expired or revoked refresh token, **When** the token is submitted to refresh endpoint, **Then** a 401 Unauthorized error is returned
3. **Given** a valid refresh token that has been used once, **When** an attempt is made to reuse it (token rotation), **Then** the appropriate security policy is enforced (either reject or issue new refresh token based on configuration)

---

### User Story 5 - User Logout and Token Revocation (Priority: P3)

Users can explicitly log out, which revokes their tokens and prevents further use, enhancing security.

**Why this priority**: Logout provides explicit session termination and improved security. It's important for production systems but not essential for basic functionality.

**Independent Test**: Can be fully tested by logging in, then making a POST request to `/v1/auth/logout` with the access token, then attempting to use the same token on a protected endpoint and verifying it's rejected.

**Acceptance Scenarios**:

1. **Given** a valid access token, **When** user calls logout endpoint, **Then** the token is revoked and a 204 No Content response is returned
2. **Given** a revoked access token, **When** attempting to access protected resources, **Then** a 401 Unauthorized error is returned
3. **Given** a logged out user, **When** attempting to use the associated refresh token, **Then** a 401 Unauthorized error is returned

---

## Clarifications

### Session 2025-10-07

- Q: How should the system handle registration attempts with previously deleted user emails? → A: Allow re-registration with same email (treat as new user with new UUID)
- Q: What rate limiting strategy should be enforced for authentication endpoints? → A: 5 attempts per IP per 15 minutes (standard security)
- Q: Which token revocation storage strategy should be implemented? → A: Database table (persistent, no external dependency)
- Q: How should the system respond when the database is unavailable during authentication operations? → A: Return 503 Service Unavailable with Retry-After header
- Q: How should the system handle concurrent login attempts from the same user? → A: Invalidate previous session on new login (single session only)

### Edge Cases

- **Deleted Email Re-registration**: System allows re-registration with previously deleted email addresses, treating them as new users with new UUID (no data restoration)
- **Rate Limiting**: Login endpoint enforces 5 failed attempts per IP address per 15 minutes, returning 429 Too Many Requests with Retry-After header
- **Database Unavailability**: System returns 503 Service Unavailable with Retry-After header (60 seconds) when database connection fails during authentication operations
- **Concurrent Login Sessions**: System invalidates all previous refresh tokens for a user when they login again (single active session policy), preventing multiple concurrent sessions
- What happens when JWT secret key is rotated? How are existing tokens handled?
- What happens when a token is about to expire mid-request?
- How are timezone differences handled for token expiration?

## Requirements *(mandatory)*

### Functional Requirements

**Foundation & Infrastructure**
- **FR-001**: System MUST be built with Node.js (LTS version), Express.js, and TypeScript
- **FR-002**: System MUST follow REST API Level 3 (RMM) with HATEOAS hypermedia controls
- **FR-003**: System MUST implement modular architecture with IAM module exposing a public facade
- **FR-004**: System MUST provide OpenAPI 3.x documentation served at `/api-docs`
- **FR-005**: System MUST implement structured logging with correlation IDs for all requests
- **FR-006**: System MUST provide `/health` and `/ready` endpoints for observability

**User Registration**
- **FR-007**: System MUST allow users to register with email and password via POST `/v1/users/register`
- **FR-008**: System MUST validate email format and reject invalid emails with 400 Bad Request
- **FR-009**: System MUST enforce password requirements: minimum 8 characters, at least one uppercase, one lowercase, one number, one special character
- **FR-010**: System MUST hash passwords using bcrypt (minimum cost factor 10) before storage
- **FR-011**: System MUST prevent duplicate registrations and return 409 Conflict for existing emails
- **FR-012**: System MUST return 201 Created with user resource including hypermedia links on successful registration

**User Authentication**
- **FR-013**: System MUST allow users to authenticate via POST `/v1/auth/login` with email and password
- **FR-014**: System MUST issue JWT access tokens (15-minute expiration) and refresh tokens (7-day expiration) on successful login
- **FR-015**: System MUST return 401 Unauthorized for invalid credentials without revealing whether email exists
- **FR-016**: JWT access tokens MUST include claims: user ID, email, issued-at (iat), expiration (exp)
- **FR-017**: System MUST sign JWT tokens using HS256 algorithm with a secure secret key
- **FR-018**: System MUST return tokens in response body with hypermedia links to available actions
- **FR-019-SECURITY**: System MUST enforce rate limiting of 5 failed login attempts per IP address per 15 minutes, returning 429 with Retry-After header
- **FR-019**: System MUST revoke all existing refresh tokens for a user on new login (single session policy), preventing concurrent sessions

**Protected Resource Access**
- **FR-020**: System MUST provide authentication middleware that verifies JWT tokens from Authorization header (Bearer scheme)
- **FR-021**: System MUST return 401 Unauthorized for missing, malformed, expired, or invalid tokens
- **FR-022**: System MUST make authenticated user context available to protected route handlers
- **FR-023**: System MUST provide GET `/v1/users/me` endpoint returning authenticated user's profile with hypermedia links
- **FR-024**: System MUST log all authentication failures with relevant context for security monitoring

**Token Refresh**
- **FR-025**: System MUST allow access token refresh via POST `/v1/auth/refresh` with valid refresh token
- **FR-026**: System MUST validate refresh tokens and return 401 Unauthorized for invalid/expired tokens
- **FR-027**: System MUST issue new access token with updated expiration on successful refresh
- **FR-028**: System MUST implement refresh token rotation (issue new refresh token on each refresh) for enhanced security

**Logout & Token Revocation**
- **FR-029**: System MUST provide POST `/v1/auth/logout` endpoint that revokes tokens
- **FR-030**: System MUST maintain a token revocation list in the database (revoked_tokens table) for persistence without external dependencies
- **FR-031**: System MUST check revocation status during token verification by querying the revoked_tokens table
- **FR-032**: System MUST automatically clean up expired tokens from revoked_tokens table (tokens past their natural expiration)
- **FR-033**: System MUST return 204 No Content on successful logout

**Error Handling**
- **FR-034**: System MUST return RFC 7807 Problem Details format for all errors
- **FR-035**: Error responses MUST include error code, human-readable message, and field-level validation errors where applicable
- **FR-036**: System MUST NOT leak internal implementation details in 5xx errors
- **FR-037**: System MUST return 503 Service Unavailable with Retry-After header (60 seconds) when database is unavailable, not 500 Internal Server Error

**Domain-Driven Design**
- **FR-038**: IAM module MUST be organized as a bounded context with clear domain boundaries
- **FR-039**: User MUST be implemented as an aggregate root
- **FR-040**: System MUST emit domain events for: UserRegistered, UserLoggedIn, UserLoggedOut, TokenRefreshed
- **FR-041**: System MUST use repository pattern for User aggregate persistence

### Key Entities

- **User (Aggregate Root)**: Represents a registered user in the system
  - Attributes: userId (UUID), email (unique), passwordHash, createdAt, updatedAt, lastLoginAt
  - Invariants: Email must be unique, password must meet complexity requirements

- **RefreshToken (Entity)**: Represents a refresh token associated with a user
  - Attributes: tokenId (UUID), userId, tokenHash, expiresAt, createdAt, isRevoked
  - Belongs to User aggregate

- **RevokedToken (Entity)**: Tracks revoked JWT tokens until their natural expiration
  - Attributes: tokenId (UUID), jti (JWT ID), revokedAt, expiresAt

- **Email (Value Object)**: Encapsulates email with validation logic

- **Password (Value Object)**: Encapsulates password with hashing and validation logic

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Developers can successfully register a new user account via API in under 500ms (p95 latency)
- **SC-002**: Developers can authenticate and receive JWT tokens via API in under 300ms (p95 latency)
- **SC-003**: Protected endpoints correctly validate JWT tokens and reject invalid tokens with appropriate error messages
- **SC-004**: OpenAPI documentation at `/api-docs` accurately describes all IAM endpoints with request/response examples
- **SC-005**: System logs all authentication events (registration, login, logout, failures) with structured context
- **SC-006**: All endpoints return REST Level 3 responses with appropriate hypermedia links (self, related actions)
- **SC-007**: System passes all contract tests validating REST Level 3 compliance and HATEOAS implementation
- **SC-008**: IAM module facade exposes clean interface and all internal implementation details are private
- **SC-009**: Domain events are emitted for all state changes and can be consumed by event handlers
- **SC-010**: System handles 100 concurrent authentication requests without degradation

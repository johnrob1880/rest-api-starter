# Research: REST API Starter with IAM Module

**Date**: 2025-10-07
**Purpose**: Technical research and decision documentation for implementation plan

## Technology Stack Decisions

### Decision: Node.js 20.x LTS with TypeScript 5.x

**Rationale**:
- Node.js 20.x is the current LTS (Long Term Support) version with active support until April 2026
- TypeScript 5.x provides advanced type safety features, improved performance, and better DX
- Strong ecosystem for REST API development with mature libraries
- Excellent async/await support for I/O-heavy authentication operations
- Native ES modules support for clean module boundaries

**Alternatives Considered**:
- **Node.js 18.x**: Older LTS, but 20.x provides better performance and newer V8 features
- **Deno**: More modern runtime but smaller ecosystem, less mature for enterprise
- **Bun**: Fastest performance but still early-stage, not production-ready for enterprise

### Decision: Express.js 4.x for HTTP Framework

**Rationale**:
- Industry-standard, battle-tested HTTP framework with 10+ years of production use
- Minimal and unopinionated, perfect for implementing clean architecture
- Excellent middleware ecosystem for authentication, logging, validation
- Easy integration with OpenAPI documentation tools
- Strong TypeScript support via @types/express

**Alternatives Considered**:
- **Fastify**: Faster performance but less mature ecosystem, more opinionated
- **NestJS**: Full framework with DI container, but adds unnecessary complexity for starter project
- **Hapi**: Good structure but heavier, declining community support

### Decision: PostgreSQL 15+ with Drizzle ORM

**Rationale**:
- PostgreSQL is enterprise-grade, ACID-compliant, perfect for user authentication data
- Drizzle ORM is TypeScript-first with excellent type inference and compile-time safety
- Lightweight ORM with minimal runtime overhead (important for <200ms latency)
- Schema migrations built-in with `drizzle-kit`
- No decorators or reflection, aligns with clean, explicit TypeScript code
- Better performance than TypeORM/Sequelize for simple CRUD operations

**Alternatives Considered**:
- **TypeORM**: More mature but uses decorators (violates clean architecture), heavier runtime
- **Prisma**: Great DX but client generation adds build step complexity, schema in separate language
- **Kysely**: Excellent type safety but more verbose, no built-in migration tool

### Decision: jsonwebtoken for JWT Implementation

**Rationale**:
- Most popular JWT library for Node.js (9M+ weekly downloads)
- Supports HS256, RS256, and other signing algorithms
- Simple API for signing, verifying, and decoding tokens
- Well-maintained and security-audited

**Alternatives Considered**:
- **jose**: More modern, supports JWE encryption, but more complex API
- **passport-jwt**: Tied to Passport.js middleware, adds unnecessary layer

### Decision: bcrypt for Password Hashing

**Rationale**:
- Industry standard for password hashing with adaptive cost factor
- Provides salt generation and hash comparison in one package
- Native C++ bindings for performance (with pure JS fallback)
- Cost factor 10 provides good security/performance balance (~100ms hash time)

**Alternatives Considered**:
- **argon2**: More secure (winner of password hashing competition) but requires native bindings, harder to deploy
- **scrypt**: Good security but slower, less battle-tested in Node.js ecosystem

### Decision: Zod for Schema Validation

**Rationale**:
- TypeScript-first validation library with type inference
- Schema definitions generate TypeScript types automatically
- Excellent error messages for client validation feedback
- Composable schemas (perfect for Email, Password value objects)
- Zero dependencies, small bundle size

**Alternatives Considered**:
- **Joi**: Popular but not TypeScript-native, requires separate type definitions
- **class-validator**: Uses decorators (couples validation to classes), violates clean architecture
- **Yup**: Good but Zod has better TypeScript integration

### Decision: Winston for Structured Logging

**Rationale**:
- Most popular logging library for Node.js
- Supports structured logging (JSON format) with metadata
- Multiple transports (console, file, external services)
- Log levels, correlation ID support via child loggers
- Production-ready with error handling

**Alternatives Considered**:
- **Pino**: Faster performance but less ecosystem support, more complex configuration
- **Bunyan**: Good structured logging but less actively maintained

### Decision: Swagger-UI-Express for OpenAPI Documentation

**Rationale**:
- Simple Express middleware to serve Swagger UI
- Supports OpenAPI 3.x specification
- Interactive API documentation at `/api-docs`
- Can load YAML or JSON OpenAPI specs

**Alternatives Considered**:
- **Redoc**: Better design but less interactive (no "Try it out" feature)
- **swagger-jsdoc**: Generates spec from JSDoc comments, but we prefer separate YAML files for clarity

### Decision: Jest + Supertest for Testing

**Rationale**:
- Jest is the de facto standard for Node.js testing with TypeScript support
- Supertest provides high-level HTTP assertions for API contract testing
- Built-in mocking, coverage reporting, and watch mode
- Excellent TypeScript support with ts-jest

**Alternatives Considered**:
- **Vitest**: Faster but less mature, smaller ecosystem
- **Mocha + Chai**: More verbose setup, less TypeScript-friendly

## Architecture Patterns

### Decision: Clean Architecture / Hexagonal Architecture

**Rationale**:
- Separates business logic (domain) from infrastructure concerns
- Domain layer is framework-agnostic (can swap Express for Fastify without touching domain)
- Testable in isolation (unit tests don't need database or HTTP server)
- Aligns perfectly with DDD principles from constitution

**Key Layers**:
1. **Domain Layer**: Aggregates, entities, value objects, domain events (pure TypeScript, no dependencies)
2. **Application Layer**: Commands, queries, handlers (orchestrates domain logic)
3. **Infrastructure Layer**: Repositories, JWT service, password service (external dependencies)
4. **Presentation Layer**: Controllers, routes, DTOs (HTTP/REST interface)

### Decision: CQRS Pattern (Command Query Responsibility Segregation)

**Rationale**:
- Clear separation between write operations (commands) and read operations (queries)
- Commands: RegisterUser, LoginUser, RefreshToken, LogoutUser (mutate state, emit events)
- Queries: GetUserProfile (read-only, no side effects)
- Simplifies business logic and enables independent scaling of reads/writes
- Aligns with constitution requirement for CQRS

**Implementation Approach**:
- Command handlers process commands, validate business rules, emit domain events
- Query handlers return DTOs optimized for API responses
- No shared logic between commands and queries (except domain models)

### Decision: Repository Pattern for Data Access

**Rationale**:
- Abstracts persistence layer from domain logic
- UserRepository provides methods like `findByEmail()`, `save()`, `findById()`
- Repository interface in domain layer, implementation in infrastructure layer
- Easy to mock for unit testing
- Required by constitution (DDD principle VI)

### Decision: Domain Events for State Changes

**Rationale**:
- All state changes emit domain events (UserRegistered, UserLoggedIn, etc.)
- Events enable future cross-module integration (e.g., email notifications, audit logs)
- Event handlers are asynchronous and don't block command execution
- Required by constitution (DDD principle VI, CQRS principle VII)

**Event Flow**:
1. Command handler validates and executes business logic
2. Aggregate emits domain event
3. Event publisher publishes event to event bus (in-memory for now, can swap to RabbitMQ/Kafka later)
4. Event handlers react asynchronously

## Security Best Practices

### Decision: JWT Access Tokens (15-minute expiration) + Refresh Tokens (7-day expiration)

**Rationale**:
- Short-lived access tokens limit damage from token theft
- Refresh tokens enable long-lived sessions without re-authentication
- Access tokens stored client-side (localStorage/memory), refresh tokens in httpOnly cookies (more secure)
- Refresh token rotation (issue new refresh token on each use) prevents replay attacks

### Decision: bcrypt Cost Factor 10

**Rationale**:
- Cost factor 10 provides ~100ms hash time (acceptable for <500ms registration latency)
- Balances security (resistant to brute force) with performance
- Can increase cost factor later as hardware improves

### Decision: Token Revocation via In-Memory Store (or Redis)

**Rationale**:
- For MVP, in-memory Map of revoked token JTIs is sufficient
- For production, Redis provides distributed revocation list with TTL expiration
- Revoked tokens are checked during JWT verification middleware
- Tokens auto-expire from revocation list when JWT naturally expires

## HATEOAS Implementation

### Decision: HAL (Hypertext Application Language) Format

**Rationale**:
- Standard format for hypermedia links in JSON
- Links in `_links` object with standard relations (self, next, prev, etc.)
- Supported by many REST clients and documentation tools

**Example Response**:
```json
{
  "userId": "123e4567-e89b-12d3-a456-426614174000",
  "email": "user@example.com",
  "createdAt": "2025-10-07T12:34:56Z",
  "_links": {
    "self": {
      "href": "/v1/users/123e4567-e89b-12d3-a456-426614174000"
    },
    "profile": {
      "href": "/v1/users/me"
    },
    "logout": {
      "href": "/v1/auth/logout",
      "method": "POST"
    }
  }
}
```

### Decision: State-Based Action Discovery

**Rationale**:
- Links represent available actions based on current resource state
- Authenticated users see "logout" link, unauthenticated users see "login" link
- Aligns with REST Level 3 and HATEOAS principles from constitution

## Error Handling

### Decision: RFC 7807 Problem Details Format

**Rationale**:
- Standard format for HTTP error responses
- Includes type, title, status, detail, instance fields
- Supports custom fields for validation errors

**Example Error Response**:
```json
{
  "type": "https://api.example.com/errors/validation-error",
  "title": "Validation Error",
  "status": 400,
  "detail": "One or more fields failed validation",
  "instance": "/v1/users/register",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email format"
    },
    {
      "field": "password",
      "message": "Password must be at least 8 characters"
    }
  ]
}
```

## Performance Considerations

### Decision: Database Connection Pooling

**Rationale**:
- Drizzle uses PostgreSQL connection pool (pg library)
- Pool size: 10-20 connections (sufficient for 100+ concurrent requests)
- Connection timeout: 10 seconds
- Idle timeout: 30 seconds

### Decision: Async/Await for All I/O Operations

**Rationale**:
- Non-blocking I/O for database queries, bcrypt hashing, JWT operations
- Enables high concurrency without multithreading
- Aligns with Node.js event loop architecture

### Decision: No Caching for MVP

**Rationale**:
- Authentication operations are not cacheable (security concern)
- User profile queries can be cached later if needed (Redis)
- Focus on correct implementation first, optimize later

## Deployment & Operations

### Decision: Docker Containerization

**Rationale**:
- Consistent deployment across environments (dev, staging, prod)
- PostgreSQL runs in separate container
- Docker Compose for local development
- Production deployment to Kubernetes/ECS/Cloud Run

### Decision: Environment-Based Configuration

**Rationale**:
- Environment variables for secrets (JWT_SECRET, DATABASE_URL)
- Config files in `src/config/` with defaults and environment overrides
- Validation of required environment variables at startup

### Decision: Health and Readiness Endpoints

**Rationale**:
- `/health`: Returns 200 if server is running (liveness probe)
- `/ready`: Returns 200 if server can accept traffic (database connected, etc.) (readiness probe)
- Required for Kubernetes health checks

## Migration Path

### Decision: Drizzle Kit for Schema Migrations

**Rationale**:
- Type-safe migrations generated from TypeScript schema
- `drizzle-kit generate` creates SQL migration files
- `drizzle-kit migrate` applies migrations to database
- Version-controlled migration history

### Decision: Initial Schema

**Tables**:
1. `users`: userId (UUID PK), email (unique), passwordHash, createdAt, updatedAt, lastLoginAt
2. `refresh_tokens`: tokenId (UUID PK), userId (FK), tokenHash, expiresAt, createdAt, isRevoked
3. `revoked_tokens`: tokenId (UUID PK), jti (JWT ID), revokedAt, expiresAt

**Indexes**:
- `users.email` (unique index for fast lookup)
- `refresh_tokens.userId` (foreign key index)
- `refresh_tokens.expiresAt` (for cleanup of expired tokens)
- `revoked_tokens.jti` (for fast revocation checks)
- `revoked_tokens.expiresAt` (for cleanup of expired tokens)

## Open Questions Resolved

### Question: How to handle JWT secret rotation?
**Resolution**: For MVP, single JWT_SECRET in environment variable. For production, implement key rotation with key ID (kid) in JWT header and multiple keys in config. New tokens use new key, old tokens verified with old key until expiration.

### Question: Should refresh tokens be stored hashed?
**Resolution**: Yes, store SHA-256 hash of refresh token in database. Prevents token theft if database is compromised. Compare hash during refresh.

### Question: How to prevent brute force attacks on login?
**Resolution**: Implement rate limiting middleware (express-rate-limit) with Redis backing store. Limit to 5 login attempts per IP per 15 minutes. Return 429 Too Many Requests.

### Question: Should we use UUID v4 or v7 for user IDs?
**Resolution**: Use UUID v7 (time-ordered UUIDs) for better database index performance and sortability. Requires `uuid` package with v7 support or `uuidv7` package.

### Question: How to handle database connection failures during authentication?
**Resolution**: Return 503 Service Unavailable (not 500 Internal Server Error). Include retry-after header. Log error with correlation ID for debugging.

## Summary

All technical decisions align with constitution requirements:
- ✅ REST Level 3 with HATEOAS (HAL format)
- ✅ Modular architecture with public facade pattern
- ✅ Clean, type-safe TypeScript code
- ✅ Domain-Driven Design with aggregates, value objects, repositories
- ✅ CQRS with commands, queries, and event handlers
- ✅ OpenAPI 3.x documentation
- ✅ Structured logging and observability
- ✅ RFC 7807 error handling

Ready to proceed to Phase 1: Design (data-model.md, contracts/, quickstart.md).

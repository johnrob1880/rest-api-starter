# Implementation Plan: REST API Starter with IAM Module

**Branch**: `master` | **Date**: 2025-10-07 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/master/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Build a production-ready REST API starter using Node.js, Express, and TypeScript with a single IAM (Identity and Access Management) module implementing JWT-based authentication. The system follows REST Level 3 (HATEOAS), Domain-Driven Design, and CQRS principles with modular architecture using public facades. Core features include user registration, JWT authentication (access + refresh tokens), protected resource access, token refresh, and logout with token revocation. All endpoints follow REST Level 3 with hypermedia controls and are fully documented via OpenAPI 3.x specification.

## Technical Context

**Language/Version**: Node.js v20.x LTS, TypeScript 5.x
**Primary Dependencies**: Express.js 4.x, Drizzle ORM, jsonwebtoken, bcrypt, zod (validation), winston (logging), swagger-ui-express (OpenAPI docs)
**Storage**: PostgreSQL 15+ with Drizzle ORM for type-safe database access
**Testing**: Jest for unit/integration tests, Supertest for API contract tests
**Target Platform**: Linux/Docker server (Node.js runtime)
**Project Type**: Single backend API (REST API server)
**Performance Goals**: <500ms p95 latency for registration, <300ms p95 for authentication, 100+ concurrent requests
**Constraints**: <200ms p95 for protected endpoint access, JWT tokens stored in-memory or Redis for revocation
**Scale/Scope**: Starter foundation for enterprise-grade applications, designed to support future module additions (e.g., orders, products, payments)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### ✅ I. REST API Level 3 (Richardson Maturity Model)
- All endpoints designed with resource-oriented URIs (`/v1/users`, `/v1/auth/login`)
- HTTP verbs used correctly (POST for creation/commands, GET for queries)
- HATEOAS hypermedia links included in all responses
- Standard status codes (201 Created, 401 Unauthorized, 409 Conflict, etc.)
- **Status**: PASS

### ✅ II. Modular Architecture with Public Facades
- IAM module as bounded context with single public facade
- Internal components (repositories, services, domain logic) private
- Future modules will communicate through IAM facade only
- No circular dependencies
- **Status**: PASS

### ✅ III. Clean, Readable, Maintainable Code
- TypeScript enforces type safety
- Small, single-responsibility functions
- Descriptive naming conventions (getUserByEmail, hashPassword, verifyToken)
- No `any` types allowed
- **Status**: PASS

### ✅ IV. HATEOAS Implementation Standards
- HAL-style links in JSON responses (`_links` object)
- Standard link relations (self, login, logout, refresh, profile)
- State-based action discovery (e.g., logout link only for authenticated users)
- **Status**: PASS

### ✅ V. Observability and Debugging
- Winston structured logging with correlation IDs
- HTTP request logging middleware
- `/health` and `/ready` endpoints
- Authentication failure logging
- **Status**: PASS

### ✅ VI. Domain-Driven Design (DDD)
- IAM bounded context with ubiquitous language (User, Email, Password, RefreshToken)
- User as aggregate root
- Value objects for Email and Password
- Repository pattern for persistence
- Domain events (UserRegistered, UserLoggedIn, etc.)
- **Status**: PASS

### ✅ VII. CQRS and Event-Driven Architecture
- Commands: RegisterUser, LoginUser, RefreshToken, LogoutUser
- Queries: GetUserProfile
- Command handlers emit domain events
- Event handlers prepared for future cross-context integration
- **Status**: PASS

### ✅ OpenAPI 3.x Documentation
- OpenAPI specification with all endpoints documented
- Request/response schemas with hypermedia links
- Error schemas (RFC 7807)
- Served at `/api-docs`
- **Status**: PASS

**Gate Result**: ✅ ALL CHECKS PASSED - Proceed with Phase 0 research

## Project Structure

### Documentation (this feature)

```
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```
src/
├── modules/
│   └── iam/                          # IAM Bounded Context
│       ├── index.ts                  # Public Facade (ONLY export)
│       ├── domain/
│       │   ├── aggregates/
│       │   │   └── User.ts           # User aggregate root
│       │   ├── value-objects/
│       │   │   ├── Email.ts          # Email value object
│       │   │   └── Password.ts       # Password value object
│       │   ├── entities/
│       │   │   ├── RefreshToken.ts   # Refresh token entity
│       │   │   └── RevokedToken.ts   # Revoked token entity
│       │   └── events/
│       │       ├── UserRegistered.ts
│       │       ├── UserLoggedIn.ts
│       │       ├── UserLoggedOut.ts
│       │       └── TokenRefreshed.ts
│       ├── application/
│       │   ├── commands/
│       │   │   ├── RegisterUser.ts
│       │   │   ├── LoginUser.ts
│       │   │   ├── RefreshToken.ts
│       │   │   └── LogoutUser.ts
│       │   ├── queries/
│       │   │   └── GetUserProfile.ts
│       │   └── handlers/
│       │       ├── CommandHandlers.ts
│       │       ├── QueryHandlers.ts
│       │       └── EventHandlers.ts
│       ├── infrastructure/
│       │   ├── persistence/
│       │   │   ├── UserRepository.ts
│       │   │   ├── RefreshTokenRepository.ts
│       │   │   └── RevokedTokenRepository.ts
│       │   ├── database/
│       │   │   ├── schema.ts         # Drizzle schema
│       │   │   └── migrations/
│       │   └── services/
│       │       ├── JwtService.ts
│       │       ├── PasswordService.ts
│       │       └── EventPublisher.ts
│       └── presentation/
│           ├── http/
│           │   ├── routes.ts         # Express routes
│           │   ├── controllers/
│           │   │   ├── RegistrationController.ts
│           │   │   ├── AuthenticationController.ts
│           │   │   └── UserController.ts
│           │   ├── middleware/
│           │   │   └── AuthMiddleware.ts
│           │   └── dtos/
│           │       ├── RegisterRequest.ts
│           │       ├── LoginRequest.ts
│           │       └── UserResponse.ts
│           └── openapi/
│               └── iam-spec.yaml     # OpenAPI 3.x spec
├── shared/
│   ├── infrastructure/
│   │   ├── logging/
│   │   │   └── Logger.ts             # Winston logger
│   │   ├── http/
│   │   │   ├── ErrorHandler.ts       # RFC 7807 errors
│   │   │   └── HateoasBuilder.ts     # Hypermedia link builder
│   │   └── validation/
│   │       └── ValidationPipe.ts     # Zod validation
│   └── types/
│       └── index.ts                  # Shared types
├── config/
│   ├── database.ts
│   ├── jwt.ts
│   └── app.ts
└── server.ts                         # Express app entry point

tests/
├── contract/
│   └── iam/
│       ├── registration.test.ts
│       ├── authentication.test.ts
│       ├── protected-access.test.ts
│       ├── token-refresh.test.ts
│       └── logout.test.ts
├── integration/
│   └── iam/
│       ├── user-lifecycle.test.ts
│       └── token-revocation.test.ts
└── unit/
    └── iam/
        ├── domain/
        │   ├── User.test.ts
        │   ├── Email.test.ts
        │   └── Password.test.ts
        └── application/
            ├── RegisterUser.test.ts
            └── LoginUser.test.ts

docs/
└── architecture/
    └── iam-module.md                 # Domain glossary + architecture
```

**Structure Decision**: Single backend API project with modular DDD architecture. The IAM module follows clean architecture/hexagonal architecture principles with clear separation:
- **Domain Layer**: Aggregates, entities, value objects, domain events (business logic)
- **Application Layer**: CQRS commands/queries with handlers (use cases)
- **Infrastructure Layer**: Persistence, external services (Drizzle ORM, JWT, bcrypt)
- **Presentation Layer**: HTTP controllers, routes, DTOs, OpenAPI specs (API interface)

The `src/modules/iam/index.ts` facade is the ONLY public export point. All other internal components are private to the module.

## Complexity Tracking

*Fill ONLY if Constitution Check has violations that must be justified*

No violations. All constitution principles are followed.

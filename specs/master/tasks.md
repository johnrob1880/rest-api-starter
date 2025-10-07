# Tasks: REST API Starter with IAM Module

**Input**: Design documents from `/specs/master/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are **NOT** included in this task breakdown as they were not explicitly requested in the feature specification. Tasks focus on implementing the core IAM functionality.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3, US4, US5)
- Include exact file paths in descriptions

## Path Conventions
- **Single project**: `src/`, `tests/` at repository root
- Paths shown below are absolute based on plan.md structure

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Initialize Node.js project with package.json (npm init)
- [X] T002 Install core dependencies: TypeScript 5.x, Express.js 4.x, @types/express, @types/node
- [X] T003 [P] Configure TypeScript with tsconfig.json (strict mode, ES2022, path aliases)
- [X] T004 [P] Configure ESLint and Prettier for code quality
- [X] T005 [P] Create .gitignore (node_modules, dist, .env, etc.)
- [X] T006 [P] Create .env.example with required environment variables (DATABASE_URL, JWT_SECRET, PORT, etc.)
- [X] T007 Install database dependencies: Drizzle ORM, drizzle-kit, pg (PostgreSQL client)
- [X] T008 [P] Install auth dependencies: jsonwebtoken, bcrypt, @types/jsonwebtoken, @types/bcrypt
- [X] T009 [P] Install validation and logging: zod, winston
- [X] T010 [P] Install OpenAPI dependencies: swagger-ui-express, @types/swagger-ui-express
- [X] T011 [P] Install testing dependencies: jest, ts-jest, supertest, @types/jest, @types/supertest
- [X] T012 [P] Create npm scripts in package.json (dev, build, test, lint, db:generate, db:migrate, db:studio)
- [X] T013 Create project directory structure per plan.md (src/modules/iam, src/shared, src/config, tests/)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T014 Create Drizzle database schema in src/modules/iam/infrastructure/database/schema.ts (users, refresh_tokens, revoked_tokens tables)
- [X] T015 Configure Drizzle in drizzle.config.ts (PostgreSQL connection, migrations path)
- [X] T016 Generate initial database migration with drizzle-kit generate
- [X] T017 Create database configuration in src/config/database.ts (connection pool, retry logic)
- [X] T018 [P] Create JWT configuration in src/config/jwt.ts (secret, expiration times, algorithm)
- [X] T019 [P] Create app configuration in src/config/app.ts (port, environment, CORS settings)
- [X] T020 [P] Implement Winston logger in src/shared/infrastructure/logging/Logger.ts (structured logging, correlation IDs)
- [X] T021 [P] Implement RFC 7807 error handler in src/shared/infrastructure/http/ErrorHandler.ts (Problem Details format)
- [X] T022 [P] Implement HATEOAS link builder in src/shared/infrastructure/http/HateoasBuilder.ts (HAL format)
- [X] T023 [P] Implement Zod validation pipe in src/shared/infrastructure/validation/ValidationPipe.ts
- [X] T024 [P] Create shared types in src/shared/types/index.ts (Result<T,E>, DomainEvent, etc.)
- [X] T025 Create Express app entry point in src/server.ts (middleware setup, route registration, error handling)
- [X] T026 [P] Implement /health endpoint in src/server.ts (liveness probe)
- [X] T027 [P] Implement /ready endpoint in src/server.ts (readiness probe with database check)
- [X] T028 Apply database migrations to set up tables (npm run db:migrate)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - User Registration and Account Creation (Priority: P1) 🎯 MVP

**Goal**: Enable new users to register with email and password, creating accounts with hashed passwords

**Independent Test**: POST to `/v1/users/register` with valid email/password → 201 Created with user resource and hypermedia links

### Domain Layer for User Story 1

- [X] T029 [P] [US1] Create Email value object in src/modules/iam/domain/value-objects/Email.ts (RFC 5322 validation, lowercase normalization)
- [X] T030 [P] [US1] Create Password value object in src/modules/iam/domain/value-objects/Password.ts (complexity validation, bcrypt hashing)
- [X] T031 [US1] Create User aggregate root in src/modules/iam/domain/aggregates/User.ts (registration factory method, invariants)
- [X] T032 [P] [US1] Create UserRegistered event in src/modules/iam/domain/events/UserRegistered.ts

### Application Layer for User Story 1

- [X] T033 [US1] Create RegisterUser command in src/modules/iam/application/commands/RegisterUser.ts (command DTO)
- [X] T034 [US1] Implement RegisterUser command handler in src/modules/iam/application/handlers/CommandHandlers.ts (validate, create user, emit event)

### Infrastructure Layer for User Story 1

- [X] T035 [US1] Create UserRepository interface in src/modules/iam/domain (abstraction)
- [X] T036 [US1] Implement UserRepository in src/modules/iam/infrastructure/persistence/UserRepository.ts (Drizzle ORM, findByEmail, save, exists)
- [X] T037 [P] [US1] Implement PasswordService in src/modules/iam/infrastructure/services/PasswordService.ts (bcrypt wrapper, hash, compare)
- [X] T038 [P] [US1] Implement EventPublisher in src/modules/iam/infrastructure/services/EventPublisher.ts (in-memory event bus for MVP)

### Presentation Layer for User Story 1

- [X] T039 [US1] Create RegisterRequest DTO in src/modules/iam/presentation/http/dtos/RegisterRequest.ts (Zod schema validation)
- [X] T040 [US1] Create UserResponse DTO in src/modules/iam/presentation/http/dtos/UserResponse.ts (with HATEOAS links)
- [X] T041 [US1] Implement RegistrationController in src/modules/iam/presentation/http/controllers/RegistrationController.ts (handle POST /v1/users/register)
- [X] T042 [US1] Register registration routes in src/modules/iam/presentation/http/routes.ts (POST /v1/users/register)
- [X] T043 [US1] Mount IAM routes in src/server.ts

### IAM Module Facade for User Story 1

- [X] T044 [US1] Create IAM public facade in src/modules/iam/index.ts (export only registration functionality for now)

### OpenAPI Documentation for User Story 1

- [X] T045 [US1] Add registration endpoint to src/modules/iam/presentation/openapi/iam-spec.yaml (based on contracts/iam-openapi.yaml)
- [X] T046 [US1] Configure Swagger UI in src/server.ts to serve OpenAPI spec at /api-docs

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - User Authentication and JWT Token Issuance (Priority: P1)

**Goal**: Allow registered users to log in with credentials and receive JWT access + refresh tokens

**Independent Test**: POST to `/v1/auth/login` with valid credentials → 200 OK with accessToken, refreshToken, and hypermedia links

### Domain Layer for User Story 2

- [X] T047 [P] [US2] Create RefreshToken entity in src/modules/iam/domain/entities/RefreshToken.ts (token hash, expiration, isValid method)
- [X] T048 [P] [US2] Create UserLoggedIn event in src/modules/iam/domain/events/UserLoggedIn.ts
- [X] T049 [US2] Add authenticate method to User aggregate in src/modules/iam/domain/aggregates/User.ts (password comparison)
- [X] T050 [US2] Add updateLastLogin method to User aggregate in src/modules/iam/domain/aggregates/User.ts

### Application Layer for User Story 2

- [X] T051 [US2] Create LoginUser command in src/modules/iam/application/commands/LoginUser.ts
- [X] T052 [US2] Implement LoginUser command handler in src/modules/iam/application/handlers/CommandHandlers.ts (validate credentials, issue tokens, emit event, revoke old tokens per single-session policy)

### Infrastructure Layer for User Story 2

- [X] T053 [US2] Create RefreshTokenRepository interface in src/modules/iam/domain
- [X] T054 [US2] Implement RefreshTokenRepository in src/modules/iam/infrastructure/persistence/RefreshTokenRepository.ts (save, findByTokenHash, revokeAllByUserId)
- [X] T055 [US2] Implement JwtService in src/modules/iam/infrastructure/services/JwtService.ts (sign tokens, verify tokens, generate JTI)
- [X] T056 [US2] Add rate limiting middleware in src/modules/iam/presentation/http/middleware/ (express-rate-limit for 5 attempts per IP per 15min)

### Presentation Layer for User Story 2

- [X] T057 [US2] Create LoginRequest DTO in src/modules/iam/presentation/http/dtos/LoginRequest.ts (Zod validation)
- [X] T058 [US2] Create LoginResponse DTO in src/modules/iam/presentation/http/dtos/ (accessToken, refreshToken, expiresIn, tokenType, links)
- [X] T059 [US2] Implement AuthenticationController in src/modules/iam/presentation/http/controllers/AuthenticationController.ts (handle POST /v1/auth/login with rate limiting)
- [X] T060 [US2] Register authentication routes in src/modules/iam/presentation/http/routes.ts (POST /v1/auth/login)

### IAM Module Facade Update for User Story 2

- [X] T061 [US2] Update IAM facade in src/modules/iam/index.ts (export login functionality)

### OpenAPI Documentation for User Story 2

- [X] T062 [US2] Add login endpoint to src/modules/iam/presentation/openapi/iam-spec.yaml (with 429 rate limit response)

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Protected Resource Access with JWT Verification (Priority: P1)

**Goal**: Enable protected endpoints to verify JWT tokens and return authenticated user profile

**Independent Test**: GET to `/v1/users/me` with valid Bearer token → 200 OK with user profile and hypermedia links

### Application Layer for User Story 3

- [X] T063 [US3] Create GetUserProfile query in src/modules/iam/application/queries/GetUserProfile.ts
- [X] T064 [US3] Implement GetUserProfile query handler in src/modules/iam/application/handlers/QueryHandlers.ts

### Infrastructure Layer for User Story 3

- [X] T065 [US3] Create RevokedTokenRepository interface in src/modules/iam/domain
- [X] T066 [US3] Implement RevokedTokenRepository in src/modules/iam/infrastructure/persistence/RevokedTokenRepository.ts (isRevoked by JTI)

### Presentation Layer for User Story 3

- [X] T067 [US3] Implement AuthMiddleware in src/modules/iam/presentation/http/middleware/AuthMiddleware.ts (verify JWT, check revocation, attach user context)
- [X] T068 [US3] Implement UserController in src/modules/iam/presentation/http/controllers/UserController.ts (handle GET /v1/users/me)
- [X] T069 [US3] Register user routes in src/modules/iam/presentation/http/routes.ts (GET /v1/users/me with AuthMiddleware)

### IAM Module Facade Update for User Story 3

- [X] T070 [US3] Update IAM facade in src/modules/iam/index.ts (export AuthMiddleware for use by future modules)

### OpenAPI Documentation for User Story 3

- [X] T071 [US3] Add GET /v1/users/me endpoint to src/modules/iam/presentation/openapi/iam-spec.yaml (with Bearer auth requirement)

**Checkpoint**: All P1 user stories (MVP) should now be independently functional. System can authenticate users and protect resources.

---

## Phase 6: User Story 4 - JWT Token Refresh (Priority: P2)

**Goal**: Allow users to refresh their access token using a refresh token without re-authentication

**Independent Test**: POST to `/v1/auth/refresh` with valid refresh token → 200 OK with new accessToken and refreshToken (rotation)

### Domain Layer for User Story 4

- [X] T072 [P] [US4] Create TokenRefreshed event in src/modules/iam/domain/events/TokenRefreshed.ts

### Application Layer for User Story 4

- [X] T073 [US4] Create RefreshToken command in src/modules/iam/application/commands/RefreshToken.ts
- [X] T074 [US4] Implement RefreshToken command handler in src/modules/iam/application/handlers/CommandHandlers.ts (validate refresh token, issue new tokens with rotation, emit event)

### Presentation Layer for User Story 4

- [X] T075 [US4] Create RefreshRequest DTO in src/modules/iam/presentation/http/dtos/ (Zod validation)
- [X] T076 [US4] Add refresh method to AuthenticationController in src/modules/iam/presentation/http/controllers/AuthenticationController.ts (POST /v1/auth/refresh)
- [X] T077 [US4] Register refresh route in src/modules/iam/presentation/http/routes.ts (POST /v1/auth/refresh)

### OpenAPI Documentation for User Story 4

- [X] T078 [US4] Add refresh endpoint to src/modules/iam/presentation/openapi/iam-spec.yaml

**Checkpoint**: User Story 4 complete. Token refresh works independently.

---

## Phase 7: User Story 5 - User Logout and Token Revocation (Priority: P3)

**Goal**: Allow users to explicitly log out, revoking their tokens to prevent further use

**Independent Test**: POST to `/v1/auth/logout` with valid token → 204 No Content. Subsequent requests with same token return 401.

### Domain Layer for User Story 5

- [X] T079 [P] [US5] Create RevokedToken entity in src/modules/iam/domain/entities/RevokedToken.ts
- [X] T080 [P] [US5] Create UserLoggedOut event in src/modules/iam/domain/events/UserLoggedOut.ts

### Application Layer for User Story 5

- [X] T081 [US5] Create LogoutUser command in src/modules/iam/application/commands/LogoutUser.ts
- [X] T082 [US5] Implement LogoutUser command handler in src/modules/iam/application/handlers/CommandHandlers.ts (revoke access token JTI, revoke all refresh tokens, emit event)

### Infrastructure Layer for User Story 5

- [X] T083 [US5] Implement add and isRevoked methods in RevokedTokenRepository (database table revoked_tokens)

### Presentation Layer for User Story 5

- [X] T084 [US5] Add logout method to AuthenticationController in src/modules/iam/presentation/http/controllers/AuthenticationController.ts (POST /v1/auth/logout)
- [X] T085 [US5] Register logout route in src/modules/iam/presentation/http/routes.ts (POST /v1/auth/logout with AuthMiddleware)

### OpenAPI Documentation for User Story 5

- [X] T086 [US5] Add logout endpoint to src/modules/iam/presentation/openapi/iam-spec.yaml

**Checkpoint**: All user stories complete. Full IAM functionality delivered.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T087 [P] Implement token cleanup job in src/modules/iam/infrastructure/ (remove expired tokens from revoked_tokens and refresh_tokens tables)
- [X] T088 [P] Add request logging middleware in src/server.ts (Winston HTTP logger with correlation IDs)
- [X] T089 [P] Implement database unavailability error handling in src/shared/infrastructure/http/ErrorHandler.ts (503 Service Unavailable with Retry-After: 60)
- [X] T090 [P] Create domain glossary documentation in docs/architecture/iam-module.md (ubiquitous language reference)
- [X] T091 [P] Validate OpenAPI spec completeness (all endpoints, examples, error schemas documented)
- [X] T092 Create Docker Compose file for local development (PostgreSQL container)
- [X] T093 [P] Create README.md with quickstart instructions (based on specs/master/quickstart.md)
- [X] T094 Configure Jest for unit/integration/contract tests (jest.config.js)
- [X] T095 [P] Add pre-commit hooks (lint, format check) using husky
- [X] T096 Run quickstart validation (follow specs/master/quickstart.md step-by-step)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational completion - Can start after Phase 2
- **User Story 2 (Phase 4)**: Depends on Foundational completion AND User Story 1 (needs User aggregate) - Sequential after US1
- **User Story 3 (Phase 5)**: Depends on Foundational completion AND User Story 2 (needs JWT service) - Sequential after US2
- **User Story 4 (Phase 6)**: Depends on User Story 2 (refresh token infrastructure) - Sequential after US2, can parallel with US3
- **User Story 5 (Phase 7)**: Depends on User Story 3 (needs AuthMiddleware) - Sequential after US3
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Independent after Foundational - MVP foundation
- **User Story 2 (P1)**: Depends on User Story 1 (User aggregate) - MVP auth
- **User Story 3 (P1)**: Depends on User Story 2 (JWT service) - MVP complete
- **User Story 4 (P2)**: Depends on User Story 2 (refresh token infrastructure) - Enhancement
- **User Story 5 (P3)**: Depends on User Story 3 (AuthMiddleware) - Security enhancement

### Within Each User Story

- Domain layer components (aggregates, value objects, entities, events) can run in parallel where marked [P]
- Application layer (commands/queries) depends on domain layer
- Infrastructure layer repositories depend on domain interfaces
- Presentation layer controllers depend on application handlers
- Routes registration depends on controllers
- OpenAPI documentation can be done in parallel with implementation

### Parallel Opportunities

- **Phase 1**: Tasks T003-T006, T008-T011 can all run in parallel (different config files)
- **Phase 2**: Tasks T018-T024 can run in parallel (different shared infrastructure files)
- **Within each user story**: Tasks marked [P] within the same phase can run in parallel (different files)

Example for User Story 1:
```bash
# These can run simultaneously:
Task T029: Email value object
Task T030: Password value object
Task T032: UserRegistered event
Task T037: PasswordService
Task T038: EventPublisher
```

---

## Implementation Strategy

### MVP First (User Stories 1, 2, 3 Only - Complete Authentication System)

1. Complete Phase 1: Setup (T001-T013)
2. Complete Phase 2: Foundational (T014-T028) - CRITICAL BLOCKER
3. Complete Phase 3: User Story 1 (T029-T046) - Registration
4. **STOP and VALIDATE**: Test registration independently (POST /v1/users/register)
5. Complete Phase 4: User Story 2 (T047-T062) - Login & JWT
6. **STOP and VALIDATE**: Test login independently (POST /v1/auth/login)
7. Complete Phase 5: User Story 3 (T063-T071) - Protected access
8. **STOP and VALIDATE**: Test protected endpoint (GET /v1/users/me)
9. **MVP COMPLETE** - Deploy/Demo

### Incremental Delivery (Full Feature Set)

1. Complete Setup + Foundational → Foundation ready (T001-T028)
2. Add User Story 1 → Test independently → MVP Registration ready
3. Add User Story 2 → Test independently → MVP Auth ready
4. Add User Story 3 → Test independently → **MVP COMPLETE** (full auth system)
5. Add User Story 4 → Test independently → Token refresh enhancement
6. Add User Story 5 → Test independently → Logout security enhancement
7. Complete Polish Phase → Production-ready

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together (T001-T028)
2. Once Foundational is done:
   - Cannot truly parallelize US1/US2/US3 due to dependencies
   - Recommended: Sequential implementation (US1 → US2 → US3) for MVP
   - Once MVP done, can parallelize US4 and US5 if multiple developers available
3. Polish tasks (Phase 8) can be distributed across team

---

## Notes

- [P] tasks = different files, no dependencies, can run in parallel
- [Story] label (US1-US5) maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each completed user story phase for clean git history
- Stop at any checkpoint to validate story independently
- **Tests not included**: Add test tasks if TDD approach desired (write tests → verify failure → implement → verify pass)
- Focus on clean, type-safe TypeScript code following constitutional principles
- All file paths are from repository root

---

## Task Count Summary

- **Setup**: 13 tasks
- **Foundational**: 15 tasks (BLOCKING)
- **User Story 1 (P1)**: 18 tasks (MVP registration)
- **User Story 2 (P1)**: 16 tasks (MVP authentication)
- **User Story 3 (P1)**: 9 tasks (MVP protected access)
- **User Story 4 (P2)**: 7 tasks (token refresh)
- **User Story 5 (P3)**: 8 tasks (logout)
- **Polish**: 10 tasks
- **Total**: 96 tasks

**Parallel Opportunities**: ~35 tasks marked [P] for parallel execution (different files, no dependencies)

**MVP Scope**: Phases 1-5 (T001-T071) = 71 tasks = Complete IAM authentication system

**Recommended First Sprint**: Setup + Foundational + User Story 1 (T001-T046) = 46 tasks = Working registration

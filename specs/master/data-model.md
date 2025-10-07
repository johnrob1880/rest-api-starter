# Data Model: IAM Module

**Date**: 2025-10-07
**Purpose**: Domain model and database schema design for IAM bounded context

## Ubiquitous Language

**Domain Glossary** (IAM Bounded Context):

- **User**: A person who has registered an account in the system. The User is the aggregate root that controls all authentication and authorization concerns.
- **Email**: A unique identifier for a User, validated according to RFC 5322 format.
- **Password**: A secret credential used to authenticate a User, stored as a bcrypt hash.
- **Access Token**: A short-lived JWT token (15 minutes) that grants access to protected resources.
- **Refresh Token**: A long-lived token (7 days) that can be exchanged for a new access token without re-authentication.
- **Token Revocation**: The process of invalidating a token before its natural expiration, used during logout.
- **JWT ID (jti)**: A unique identifier embedded in JWT tokens to enable revocation tracking.
- **Authentication**: The process of verifying a User's identity using their email and password.
- **Registration**: The process of creating a new User account.

## Domain Model (DDD)

### User Aggregate

**User (Aggregate Root)**
- **Purpose**: Represents a registered user with authentication credentials
- **Attributes**:
  - `userId: UUID` (v7) - Unique identifier, primary key
  - `email: Email` (value object) - Unique email address
  - `password: Password` (value object) - Password with hashing logic
  - `createdAt: DateTime` - Account creation timestamp (ISO 8601)
  - `updatedAt: DateTime` - Last modification timestamp
  - `lastLoginAt: DateTime | null` - Last successful login timestamp

**Invariants**:
1. Email MUST be unique across all users
2. Email MUST be valid RFC 5322 format
3. Password MUST meet complexity requirements (8+ chars, uppercase, lowercase, number, special char)
4. Password MUST be stored as bcrypt hash with cost factor 10
5. `userId` MUST be immutable after creation
6. `email` MUST be immutable after creation (no email changes in MVP)
7. `createdAt` MUST be immutable after creation
8. `updatedAt` MUST be updated on any aggregate modification
9. `lastLoginAt` MUST be updated on successful authentication

**Business Methods**:
- `register(email: Email, password: Password): User` - Factory method to create new user
- `authenticate(password: Password): boolean` - Verifies password against stored hash
- `updateLastLogin(): void` - Updates lastLoginAt timestamp
- `toDTO(): UserDTO` - Converts to data transfer object for API responses

**Domain Events Emitted**:
- `UserRegistered` - When new user is created
- `UserLoggedIn` - When user successfully authenticates
- `UserPasswordChanged` - When password is updated (future feature)

---

### RefreshToken Entity

**RefreshToken (Entity, part of User Aggregate)**
- **Purpose**: Represents a long-lived token for refreshing access tokens
- **Attributes**:
  - `tokenId: UUID` (v7) - Unique identifier, primary key
  - `userId: UUID` - Foreign key to User aggregate
  - `tokenHash: string` - SHA-256 hash of the refresh token
  - `expiresAt: DateTime` - Token expiration timestamp
  - `createdAt: DateTime` - Token creation timestamp
  - `isRevoked: boolean` - Revocation flag (default: false)
  - `revokedAt: DateTime | null` - Timestamp when token was revoked

**Invariants**:
1. `tokenHash` MUST be SHA-256 hash, never store plain token
2. `userId` MUST reference an existing User
3. `expiresAt` MUST be 7 days from creation
4. `isRevoked` MUST be false on creation
5. Once revoked, `isRevoked` cannot be unrevoked
6. `revokedAt` MUST be set when `isRevoked` becomes true

**Business Methods**:
- `isValid(): boolean` - Checks if token is not expired and not revoked
- `revoke(): void` - Marks token as revoked
- `isExpired(): boolean` - Checks if token is past expiration

**Domain Events Emitted**:
- `TokenRefreshed` - When refresh token is used to issue new access token
- `TokenRevoked` - When refresh token is revoked

---

### RevokedToken Entity

**RevokedToken (Entity, independent)**
- **Purpose**: Tracks revoked JWT access tokens until their natural expiration
- **Attributes**:
  - `tokenId: UUID` (v7) - Unique identifier, primary key
  - `jti: string` - JWT ID from token claims (unique)
  - `revokedAt: DateTime` - Revocation timestamp
  - `expiresAt: DateTime` - Original token expiration (for cleanup)

**Invariants**:
1. `jti` MUST be unique (from JWT claims)
2. `expiresAt` MUST match the original token expiration
3. Records can be deleted after `expiresAt` (cleanup job)

**Business Methods**:
- `isRevoked(jti: string): boolean` - Checks if a token JTI is in revocation list

**Domain Events Emitted**:
- `AccessTokenRevoked` - When access token is revoked (during logout)

---

## Value Objects

### Email (Value Object)

**Purpose**: Encapsulates email validation logic and ensures email immutability

**Attributes**:
- `value: string` - The email address

**Validation Rules**:
1. MUST match RFC 5322 email format (regex or validator library)
2. MUST be lowercase normalized
3. MUST be trimmed of whitespace
4. MUST be max 254 characters (RFC 5321)

**Example**:
```typescript
class Email {
  private readonly _value: string;

  private constructor(value: string) {
    this._value = value;
  }

  static create(email: string): Result<Email, ValidationError> {
    const trimmed = email.trim().toLowerCase();

    if (!this.isValidFormat(trimmed)) {
      return Result.fail(new ValidationError('Invalid email format'));
    }

    if (trimmed.length > 254) {
      return Result.fail(new ValidationError('Email too long'));
    }

    return Result.ok(new Email(trimmed));
  }

  get value(): string {
    return this._value;
  }

  equals(other: Email): boolean {
    return this._value === other._value;
  }

  private static isValidFormat(email: string): boolean {
    // RFC 5322 validation
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }
}
```

---

### Password (Value Object)

**Purpose**: Encapsulates password hashing, validation, and comparison logic

**Attributes**:
- `hashedValue: string` - The bcrypt hash (not stored in domain, only in persistence)

**Validation Rules**:
1. MUST be at least 8 characters
2. MUST contain at least one uppercase letter
3. MUST contain at least one lowercase letter
4. MUST contain at least one digit
5. MUST contain at least one special character (!@#$%^&*()_+-=[]{}|;:,.<>?)

**Methods**:
- `static create(plainPassword: string): Result<Password, ValidationError>` - Validates and creates password
- `static hash(plainPassword: string): Promise<string>` - Hashes password with bcrypt
- `compare(plainPassword: string, hashedPassword: string): Promise<boolean>` - Compares plain with hashed

**Example**:
```typescript
class Password {
  private constructor() {}

  static create(plainPassword: string): Result<Password, ValidationError> {
    if (plainPassword.length < 8) {
      return Result.fail(new ValidationError('Password must be at least 8 characters'));
    }

    if (!/[A-Z]/.test(plainPassword)) {
      return Result.fail(new ValidationError('Password must contain an uppercase letter'));
    }

    if (!/[a-z]/.test(plainPassword)) {
      return Result.fail(new ValidationError('Password must contain a lowercase letter'));
    }

    if (!/[0-9]/.test(plainPassword)) {
      return Result.fail(new ValidationError('Password must contain a digit'));
    }

    if (!/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(plainPassword)) {
      return Result.fail(new ValidationError('Password must contain a special character'));
    }

    return Result.ok(new Password());
  }

  static async hash(plainPassword: string): Promise<string> {
    return bcrypt.hash(plainPassword, 10); // cost factor 10
  }

  static async compare(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }
}
```

---

## Database Schema (PostgreSQL + Drizzle ORM)

### Users Table

```typescript
// src/modules/iam/infrastructure/database/schema.ts

import { pgTable, uuid, varchar, timestamp, index } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  userId: uuid('user_id').primaryKey().defaultRandom(), // UUID v4 (Drizzle default) or use custom v7
  email: varchar('email', { length: 254 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 60 }).notNull(), // bcrypt hash is 60 chars
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
}, (table) => ({
  emailIdx: index('users_email_idx').on(table.email), // Unique index for fast lookup
}));
```

**Indexes**:
- Primary key on `userId` (automatic B-tree index)
- Unique index on `email` for fast lookup and uniqueness constraint

**Constraints**:
- `email` NOT NULL, UNIQUE
- `passwordHash` NOT NULL
- `createdAt` NOT NULL, DEFAULT NOW()
- `updatedAt` NOT NULL, DEFAULT NOW()

---

### Refresh Tokens Table

```typescript
export const refreshTokens = pgTable('refresh_tokens', {
  tokenId: uuid('token_id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.userId, { onDelete: 'cascade' }),
  tokenHash: varchar('token_hash', { length: 64 }).notNull(), // SHA-256 is 64 hex chars
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  isRevoked: boolean('is_revoked').notNull().default(false),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
}, (table) => ({
  userIdIdx: index('refresh_tokens_user_id_idx').on(table.userId),
  expiresAtIdx: index('refresh_tokens_expires_at_idx').on(table.expiresAt), // For cleanup job
}));
```

**Indexes**:
- Primary key on `tokenId`
- Foreign key index on `userId` for fast lookup by user
- Index on `expiresAt` for efficient cleanup of expired tokens

**Constraints**:
- `userId` FOREIGN KEY REFERENCES users(userId) ON DELETE CASCADE
- `tokenHash` NOT NULL
- `expiresAt` NOT NULL
- `isRevoked` NOT NULL, DEFAULT FALSE

---

### Revoked Tokens Table

```typescript
export const revokedTokens = pgTable('revoked_tokens', {
  tokenId: uuid('token_id').primaryKey().defaultRandom(),
  jti: varchar('jti', { length: 36 }).notNull().unique(), // JWT ID (UUID)
  revokedAt: timestamp('revoked_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, (table) => ({
  jtiIdx: index('revoked_tokens_jti_idx').on(table.jti), // Fast revocation check
  expiresAtIdx: index('revoked_tokens_expires_at_idx').on(table.expiresAt), // For cleanup
}));
```

**Indexes**:
- Primary key on `tokenId`
- Unique index on `jti` for fast revocation checks
- Index on `expiresAt` for efficient cleanup

**Constraints**:
- `jti` NOT NULL, UNIQUE
- `revokedAt` NOT NULL, DEFAULT NOW()
- `expiresAt` NOT NULL

---

## Entity Relationships

```
┌─────────────────┐
│      User       │ (Aggregate Root)
│─────────────────│
│ userId (PK)     │
│ email (unique)  │
│ passwordHash    │
│ createdAt       │
│ updatedAt       │
│ lastLoginAt     │
└─────────────────┘
        │
        │ 1:N
        │
        ▼
┌─────────────────┐
│  RefreshToken   │ (Entity)
│─────────────────│
│ tokenId (PK)    │
│ userId (FK)     │◄──── Cascade delete when user deleted
│ tokenHash       │
│ expiresAt       │
│ createdAt       │
│ isRevoked       │
│ revokedAt       │
└─────────────────┘

┌─────────────────┐
│  RevokedToken   │ (Independent Entity)
│─────────────────│
│ tokenId (PK)    │
│ jti (unique)    │
│ revokedAt       │
│ expiresAt       │
└─────────────────┘
```

**Relationship Rules**:
1. User can have 0 to many RefreshTokens (1:N)
2. RefreshToken MUST belong to exactly one User
3. When User is deleted, all RefreshTokens are cascade deleted
4. RevokedToken is independent (no foreign key to User)

---

## Domain Events

### UserRegistered Event

```typescript
interface UserRegistered {
  eventId: string;        // UUID v7
  occurredAt: DateTime;   // ISO 8601
  aggregateId: string;    // userId
  data: {
    userId: string;
    email: string;
    registeredAt: DateTime;
  };
}
```

**Triggered By**: User.register() factory method

**Potential Handlers**:
- Send welcome email (future feature)
- Audit log entry
- Analytics tracking

---

### UserLoggedIn Event

```typescript
interface UserLoggedIn {
  eventId: string;
  occurredAt: DateTime;
  aggregateId: string;    // userId
  data: {
    userId: string;
    email: string;
    loginAt: DateTime;
    ipAddress?: string;   // Optional context
  };
}
```

**Triggered By**: Successful LoginUser command

**Potential Handlers**:
- Update lastLoginAt timestamp
- Audit log entry
- Send login notification email (if new device detected)
- Analytics tracking

---

### TokenRefreshed Event

```typescript
interface TokenRefreshed {
  eventId: string;
  occurredAt: DateTime;
  aggregateId: string;    // userId
  data: {
    userId: string;
    oldTokenId: string;   // Previous refresh token
    newTokenId: string;   // New refresh token (rotation)
    refreshedAt: DateTime;
  };
}
```

**Triggered By**: Successful RefreshToken command

**Potential Handlers**:
- Revoke old refresh token (token rotation)
- Audit log entry

---

### UserLoggedOut Event

```typescript
interface UserLoggedOut {
  eventId: string;
  occurredAt: DateTime;
  aggregateId: string;    // userId
  data: {
    userId: string;
    logoutAt: DateTime;
    revokedTokenCount: number;
  };
}
```

**Triggered By**: Successful LogoutUser command

**Potential Handlers**:
- Revoke all user's refresh tokens
- Add access token JTI to revocation list
- Audit log entry

---

## Repository Interfaces

### IUserRepository

**Purpose**: Abstracts persistence for User aggregate

**Methods**:
```typescript
interface IUserRepository {
  findById(userId: UUID): Promise<User | null>;
  findByEmail(email: Email): Promise<User | null>;
  save(user: User): Promise<void>;
  exists(email: Email): Promise<boolean>;
  delete(userId: UUID): Promise<void>; // Future feature
}
```

**Implementation Location**: `src/modules/iam/infrastructure/persistence/UserRepository.ts`

---

### IRefreshTokenRepository

**Purpose**: Abstracts persistence for RefreshToken entities

**Methods**:
```typescript
interface IRefreshTokenRepository {
  save(token: RefreshToken): Promise<void>;
  findByTokenHash(hash: string): Promise<RefreshToken | null>;
  findByUserId(userId: UUID): Promise<RefreshToken[]>;
  revoke(tokenId: UUID): Promise<void>;
  revokeAllByUserId(userId: UUID): Promise<void>;
  deleteExpired(): Promise<number>; // Cleanup job
}
```

**Implementation Location**: `src/modules/iam/infrastructure/persistence/RefreshTokenRepository.ts`

---

### IRevokedTokenRepository

**Purpose**: Abstracts persistence for RevokedToken entities

**Methods**:
```typescript
interface IRevokedTokenRepository {
  add(jti: string, expiresAt: DateTime): Promise<void>;
  isRevoked(jti: string): Promise<boolean>;
  deleteExpired(): Promise<number>; // Cleanup job
}
```

**Implementation Location**: `src/modules/iam/infrastructure/persistence/RevokedTokenRepository.ts`

---

## Data Validation Strategy

### Input Validation (Presentation Layer)

**Tool**: Zod schemas for request DTOs

**Location**: `src/modules/iam/presentation/http/dtos/`

**Example**:
```typescript
import { z } from 'zod';

export const RegisterRequestSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/).regex(/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/),
});

export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;
```

**Validation Flow**:
1. Controller receives HTTP request
2. Zod schema validates request body
3. If validation fails, return 400 Bad Request with field errors
4. If validation passes, map to command

---

### Domain Validation (Domain Layer)

**Tool**: Value objects and aggregate invariants

**Location**: `src/modules/iam/domain/value-objects/`, `src/modules/iam/domain/aggregates/`

**Strategy**:
- Value objects validate their own data (Email, Password)
- Aggregates enforce business invariants (unique email, password complexity)
- Return `Result<T, E>` pattern for validation errors

**Validation Flow**:
1. Command handler creates value objects (Email, Password)
2. Value object validation returns Result<ValueObject, ValidationError>
3. If validation fails, return error to application layer
4. If validation passes, create/update aggregate
5. Aggregate enforces invariants before persisting

---

## Summary

**Domain Model Completeness**:
- ✅ User aggregate root with clear invariants
- ✅ RefreshToken and RevokedToken entities
- ✅ Email and Password value objects with validation
- ✅ Domain events for all state changes
- ✅ Repository interfaces for persistence abstraction

**Database Schema Completeness**:
- ✅ Three tables: users, refresh_tokens, revoked_tokens
- ✅ Appropriate indexes for performance
- ✅ Foreign key relationships with cascade delete
- ✅ Timestamps with timezone support

**Alignment with Constitution**:
- ✅ DDD principles (aggregates, value objects, repositories, events)
- ✅ Ubiquitous language documented
- ✅ Clean separation of domain logic from persistence

Ready to proceed to API contracts design (OpenAPI specification).

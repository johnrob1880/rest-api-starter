# REST API Starter with IAM Module

A production-ready REST API starter built with Node.js, Express, and TypeScript, featuring a complete IAM (Identity and Access Management) module with JWT-based authentication.

## ✨ Features

- **REST Level 3 (HATEOAS)**: Full hypermedia support with HAL-style links
- **JWT Authentication**: Access tokens (15min) + Refresh tokens (7 days) with rotation
- **Domain-Driven Design (DDD)**: Clean architecture with aggregates, value objects, and domain events
- **CQRS Pattern**: Separate commands and queries for clear business logic
- **Type Safety**: Full TypeScript 5.x with strict mode
- **Database**: PostgreSQL 15+ with Drizzle ORM for type-safe queries
- **Security**: bcrypt password hashing, rate limiting, token revocation
- **OpenAPI 3.x**: Interactive API documentation at `/api-docs`
- **Structured Logging**: Winston logger with correlation IDs
- **Error Handling**: RFC 7807 Problem Details format
- **Docker Support**: Docker Compose for local development

## 🚀 Quick Start

### Prerequisites

- **Node.js**: v20.x LTS or higher
- **PostgreSQL**: v15+ (or use Docker Compose)
- **npm**: v9+ or pnpm

### Installation

```bash
# Clone the repository
git clone https://github.com/yourorg/rest-api-starter.git
cd rest-api-starter

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration (see Configuration section)

# Start PostgreSQL with Docker Compose
docker-compose up -d postgres

# Run database migrations
npm run db:generate
npm run db:migrate

# Start the development server
npm run dev
```

The API server will start on `http://localhost:3000`

### Verify Installation

```bash
# Check health endpoint
curl http://localhost:3000/health

# View API documentation
open http://localhost:3000/api-docs
```

## ⚙️ Configuration

Create a `.env` file in the project root (use `.env.example` as template):

```env
# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/api_starter

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_ACCESS_TOKEN_EXPIRATION=15m
JWT_REFRESH_TOKEN_EXPIRATION=7d

# Server
PORT=3000
NODE_ENV=development

# Logging
LOG_LEVEL=debug
```

⚠️ **Important**: Never commit `.env` to version control!

## 📖 API Documentation

### Interactive Documentation

Visit `http://localhost:3000/api-docs` for interactive Swagger UI documentation.

### Core Endpoints

#### User Registration
```bash
POST /v1/users/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}

# Response: 201 Created
{
  "userId": "018c3f1e-1234-7890-abcd-ef1234567890",
  "email": "user@example.com",
  "createdAt": "2025-10-07T12:34:56Z",
  "_links": {
    "self": { "href": "/v1/users/018c3f1e-1234-7890-abcd-ef1234567890" },
    "login": { "href": "/v1/auth/login", "method": "POST" }
  }
}
```

#### User Login
```bash
POST /v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}

# Response: 200 OK
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 900,
  "tokenType": "Bearer",
  "_links": {
    "profile": { "href": "/v1/users/me" },
    "refresh": { "href": "/v1/auth/refresh", "method": "POST" },
    "logout": { "href": "/v1/auth/logout", "method": "POST" }
  }
}
```

#### Get User Profile (Protected)
```bash
GET /v1/users/me
Authorization: Bearer <accessToken>

# Response: 200 OK
{
  "userId": "018c3f1e-1234-7890-abcd-ef1234567890",
  "email": "user@example.com",
  "createdAt": "2025-10-07T12:34:56Z",
  "lastLoginAt": "2025-10-07T14:20:30Z",
  "_links": {
    "self": { "href": "/v1/users/me" },
    "logout": { "href": "/v1/auth/logout", "method": "POST" }
  }
}
```

#### Refresh Access Token
```bash
POST /v1/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}

# Response: 200 OK (returns new access & refresh tokens)
```

#### Logout
```bash
POST /v1/auth/logout
Authorization: Bearer <accessToken>

# Response: 204 No Content
```

### Health Checks

```bash
# Liveness probe
GET /health

# Readiness probe (checks database connection)
GET /ready
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test suites
npm run test:unit        # Unit tests
npm run test:integration # Integration tests
npm run test:contract    # API contract tests
```

## 🛠️ Development

### Available Scripts

```bash
npm run dev          # Start development server with hot reload
npm run build        # Build for production
npm start            # Start production server
npm test             # Run tests
npm run lint         # Lint code with ESLint
npm run lint:fix     # Fix linting issues
npm run format       # Format code with Prettier
npm run db:generate  # Generate database migration
npm run db:migrate   # Apply database migrations
npm run db:studio    # Open Drizzle Studio (database GUI)
```

### Project Structure

```
rest-api-starter/
├── src/
│   ├── modules/
│   │   └── iam/              # IAM Bounded Context
│   │       ├── index.ts      # Public Facade (only exports)
│   │       ├── domain/       # Aggregates, entities, value objects, events
│   │       ├── application/  # Commands, queries, handlers (CQRS)
│   │       ├── infrastructure/ # Repositories, database, services
│   │       └── presentation/ # Controllers, routes, DTOs, OpenAPI
│   ├── shared/               # Shared infrastructure (logging, errors, HATEOAS)
│   ├── config/               # Configuration files
│   └── server.ts             # Express app entry point
├── tests/
│   ├── contract/             # API contract tests
│   ├── integration/          # Integration tests
│   └── unit/                 # Unit tests
├── docs/
│   └── architecture/         # Architecture documentation
├── specs/                    # Feature specifications & design docs
├── docker-compose.yml        # Docker services configuration
├── drizzle.config.ts         # Drizzle ORM configuration
└── package.json              # Dependencies and scripts
```

### Architecture

This project follows **Clean Architecture** principles with **Domain-Driven Design (DDD)**:

- **Domain Layer**: Pure business logic (aggregates, entities, value objects, events)
- **Application Layer**: Use cases via CQRS (commands, queries, handlers)
- **Infrastructure Layer**: External concerns (database, JWT, bcrypt, logging)
- **Presentation Layer**: HTTP/REST API (controllers, routes, DTOs)

The IAM module uses a **public facade pattern** - only `src/modules/iam/index.ts` exports public APIs. All other components are private to the module.

For detailed architecture, see [docs/architecture/iam-module.md](docs/architecture/iam-module.md).

## 🔒 Security

### Password Requirements

- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one digit
- At least one special character

### Token Security

- **Access tokens**: 15-minute expiration (short-lived for security)
- **Refresh tokens**: 7-day expiration with rotation (prevents replay attacks)
- **Token revocation**: Immediate invalidation via JTI tracking
- **Secure storage**: Refresh tokens stored as SHA-256 hashes

### Rate Limiting

Login endpoint is rate-limited to 5 attempts per IP per 15 minutes to prevent brute force attacks.

## 📊 Database

### Migrations

```bash
# Generate migration from schema changes
npm run db:generate

# Apply pending migrations
npm run db:migrate

# View database with Drizzle Studio
npm run db:studio
```

### Schema

- **users**: userId, email, passwordHash, timestamps
- **refresh_tokens**: tokenId, userId, tokenHash, expiration, revocation
- **revoked_tokens**: tokenId, jti (JWT ID), expiration

## 🐳 Docker

### Development with Docker Compose

```bash
# Start PostgreSQL only
docker-compose up -d postgres

# Stop services
docker-compose down

# View logs
docker-compose logs -f postgres

# Reset database (⚠️ destroys data)
docker-compose down -v
docker-compose up -d postgres
```

### Build Docker Image (Optional)

```bash
# Build API server image
docker build -t rest-api-starter .

# Run with Docker Compose
# Uncomment 'api' service in docker-compose.yml
docker-compose up -d
```

## 📚 Additional Documentation

- **[Feature Specification](specs/master/spec.md)**: Complete feature requirements
- **[Implementation Plan](specs/master/plan.md)**: Technical implementation strategy
- **[Data Model](specs/master/data-model.md)**: Domain model & database schema
- **[API Contracts](specs/master/contracts/iam-openapi.yaml)**: OpenAPI specification
- **[Architecture Guide](docs/architecture/iam-module.md)**: DDD, CQRS, and module design

## 🚧 Roadmap

### Potential Extensions

- Email verification workflow
- Password reset functionality
- Multi-factor authentication (MFA/2FA)
- Social login (OAuth2: Google, GitHub)
- Role-based access control (RBAC)
- Account deletion (soft/hard delete)
- Admin panel for user management

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the ISC License.

## 💬 Support

- **Issues**: [GitHub Issues](https://github.com/yourorg/rest-api-starter/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourorg/rest-api-starter/discussions)

---

**Built with ❤️ using Node.js, Express, TypeScript, and PostgreSQL**

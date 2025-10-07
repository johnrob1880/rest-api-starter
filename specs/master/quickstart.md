# Quickstart Guide: REST API Starter with IAM Module

**Last Updated**: 2025-10-07

## Prerequisites

- **Node.js**: v20.x LTS ([Download](https://nodejs.org/))
- **PostgreSQL**: v15+ ([Download](https://www.postgresql.org/download/))
- **npm** or **pnpm**: For dependency management
- **Docker** (optional): For containerized PostgreSQL

## Project Setup

### 1. Clone and Install Dependencies

```bash
# Clone the repository (replace with actual repo URL)
git clone https://github.com/yourorg/rest-api-starter.git
cd rest-api-starter

# Install dependencies
npm install
```

### 2. Environment Configuration

Create `.env` file in the project root:

```bash
# Database Configuration
DATABASE_URL=postgresql://postgres:password@localhost:5432/api_starter
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=api_starter
DATABASE_USER=postgres
DATABASE_PASSWORD=password

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_ACCESS_TOKEN_EXPIRATION=15m    # 15 minutes
JWT_REFRESH_TOKEN_EXPIRATION=7d    # 7 days

# Server Configuration
PORT=3000
NODE_ENV=development

# Logging
LOG_LEVEL=debug  # debug | info | warn | error
```

**⚠️ IMPORTANT**: Never commit `.env` to version control. Use `.env.example` for documentation.

### 3. Start PostgreSQL Database

#### Option A: Docker Compose (Recommended)

```bash
# Start PostgreSQL in Docker
docker-compose up -d postgres

# Verify database is running
docker ps
```

#### Option B: Local PostgreSQL

```bash
# Create database
createdb api_starter

# Or using psql
psql -U postgres -c "CREATE DATABASE api_starter;"
```

### 4. Run Database Migrations

```bash
# Generate migrations from Drizzle schema
npm run db:generate

# Apply migrations to database
npm run db:migrate

# Verify tables were created
npm run db:studio  # Opens Drizzle Studio on http://localhost:4983
```

### 5. Start the Development Server

```bash
# Start server with hot reload
npm run dev

# Server should start on http://localhost:3000
```

**Expected Output**:
```
[2025-10-07T12:34:56Z] INFO: Server starting...
[2025-10-07T12:34:56Z] INFO: Database connected successfully
[2025-10-07T12:34:56Z] INFO: Server listening on port 3000
[2025-10-07T12:34:56Z] INFO: API documentation available at http://localhost:3000/api-docs
```

## Testing the API

### Health Check

```bash
# Liveness probe (server is running)
curl http://localhost:3000/health

# Response:
# {"status":"ok","timestamp":"2025-10-07T12:34:56Z"}

# Readiness probe (database is connected)
curl http://localhost:3000/ready

# Response:
# {"status":"ready","timestamp":"2025-10-07T12:34:56Z","checks":{"database":"connected"}}
```

### User Registration

```bash
# Register a new user
curl -X POST http://localhost:3000/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'

# Response (201 Created):
# {
#   "userId": "018c3f1e-1234-7890-abcd-ef1234567890",
#   "email": "user@example.com",
#   "createdAt": "2025-10-07T12:34:56Z",
#   "_links": {
#     "self": {
#       "href": "/v1/users/018c3f1e-1234-7890-abcd-ef1234567890"
#     },
#     "login": {
#       "href": "/v1/auth/login",
#       "method": "POST"
#     }
#   }
# }
```

### User Login (Get JWT Tokens)

```bash
# Login with credentials
curl -X POST http://localhost:3000/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'

# Response (200 OK):
# {
#   "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "expiresIn": 900,
#   "tokenType": "Bearer",
#   "_links": {
#     "self": { "href": "/v1/auth/login" },
#     "profile": { "href": "/v1/users/me" },
#     "refresh": { "href": "/v1/auth/refresh", "method": "POST" },
#     "logout": { "href": "/v1/auth/logout", "method": "POST" }
#   }
# }

# Save the accessToken for next requests
ACCESS_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### Access Protected Endpoint

```bash
# Get authenticated user profile (requires Bearer token)
curl http://localhost:3000/v1/users/me \
  -H "Authorization: Bearer $ACCESS_TOKEN"

# Response (200 OK):
# {
#   "userId": "018c3f1e-1234-7890-abcd-ef1234567890",
#   "email": "user@example.com",
#   "createdAt": "2025-10-07T12:34:56Z",
#   "lastLoginAt": "2025-10-07T14:20:30Z",
#   "_links": {
#     "self": { "href": "/v1/users/me" },
#     "logout": { "href": "/v1/auth/logout", "method": "POST" }
#   }
# }
```

### Refresh Access Token

```bash
# Refresh access token (before it expires)
REFRESH_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

curl -X POST http://localhost:3000/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{\"refreshToken\": \"$REFRESH_TOKEN\"}"

# Response (200 OK):
# {
#   "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",  # New access token
#   "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...", # New refresh token (rotation)
#   "expiresIn": 900,
#   "tokenType": "Bearer",
#   "_links": { ... }
# }
```

### User Logout

```bash
# Logout (revokes tokens)
curl -X POST http://localhost:3000/v1/auth/logout \
  -H "Authorization: Bearer $ACCESS_TOKEN"

# Response (204 No Content)
# Empty response body

# Attempting to use the token after logout returns 401
curl http://localhost:3000/v1/users/me \
  -H "Authorization: Bearer $ACCESS_TOKEN"

# Response (401 Unauthorized):
# {
#   "type": "https://api.example.com/errors/token-revoked",
#   "title": "Token Revoked",
#   "status": 401,
#   "detail": "Token has been revoked (user logged out)",
#   "instance": "/v1/users/me"
# }
```

## API Documentation

### Swagger UI (Interactive)

Open your browser to: **http://localhost:3000/api-docs**

The Swagger UI provides:
- Interactive API testing ("Try it out" feature)
- Complete request/response schemas
- Example payloads for all endpoints
- Authentication setup (Bearer token)

### OpenAPI Specification (YAML)

View the raw OpenAPI spec: `specs/master/contracts/iam-openapi.yaml`

## Development Workflow

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test suites
npm run test:unit        # Unit tests only
npm run test:integration # Integration tests only
npm run test:contract    # Contract tests (API endpoints)
```

### Linting and Formatting

```bash
# Lint code (ESLint)
npm run lint

# Fix linting issues automatically
npm run lint:fix

# Format code (Prettier)
npm run format

# Check formatting without modifying files
npm run format:check
```

### Database Management

```bash
# Generate new migration from schema changes
npm run db:generate

# Apply pending migrations
npm run db:migrate

# Rollback last migration
npm run db:rollback

# Open Drizzle Studio (database GUI)
npm run db:studio

# Seed database with test data (if seeder exists)
npm run db:seed
```

### Building for Production

```bash
# Build TypeScript to JavaScript
npm run build

# Output is in dist/ directory

# Start production server
npm start
```

## Project Structure

```
rest-api-starter/
├── src/
│   ├── modules/
│   │   └── iam/                # IAM Bounded Context
│   │       ├── index.ts        # Public Facade (ONLY export)
│   │       ├── domain/         # Aggregates, entities, value objects, events
│   │       ├── application/    # Commands, queries, handlers (CQRS)
│   │       ├── infrastructure/ # Repositories, database, JWT, bcrypt
│   │       └── presentation/   # Controllers, routes, DTOs, OpenAPI
│   ├── shared/                 # Shared infrastructure (logging, errors, HATEOAS)
│   ├── config/                 # Configuration files
│   └── server.ts               # Express app entry point
├── tests/
│   ├── contract/               # API contract tests (Supertest)
│   ├── integration/            # Integration tests (cross-layer)
│   └── unit/                   # Unit tests (domain logic)
├── specs/
│   └── master/
│       ├── spec.md             # Feature specification
│       ├── plan.md             # Implementation plan
│       ├── research.md         # Technical research
│       ├── data-model.md       # Domain model & database schema
│       ├── contracts/          # OpenAPI specification
│       └── quickstart.md       # This file
├── .env.example                # Environment variable template
├── package.json                # Dependencies and scripts
├── tsconfig.json               # TypeScript configuration
└── drizzle.config.ts           # Drizzle ORM configuration
```

## Troubleshooting

### Database Connection Error

**Error**: `ECONNREFUSED 127.0.0.1:5432`

**Solution**:
```bash
# Check if PostgreSQL is running
docker ps  # If using Docker
# Or
pg_isready -h localhost -p 5432  # If local PostgreSQL

# Verify DATABASE_URL in .env
echo $DATABASE_URL
```

### Migration Errors

**Error**: `relation "users" already exists`

**Solution**:
```bash
# Drop database and recreate (⚠️ destroys data)
dropdb api_starter && createdb api_starter
npm run db:migrate
```

### JWT Verification Fails

**Error**: `401 Unauthorized - Invalid signature`

**Solution**:
- Verify JWT_SECRET in `.env` matches the server's secret
- Check that token hasn't expired (15-minute access token lifetime)
- Ensure token wasn't revoked via logout

### Port Already in Use

**Error**: `EADDRINUSE: address already in use :::3000`

**Solution**:
```bash
# Find process using port 3000
lsof -i :3000  # macOS/Linux
netstat -ano | findstr :3000  # Windows

# Kill the process or change PORT in .env
```

## Next Steps

### Adding a New Module

1. Create module directory: `src/modules/your-module/`
2. Follow IAM module structure (domain, application, infrastructure, presentation)
3. Create public facade: `src/modules/your-module/index.ts`
4. Add OpenAPI spec: `specs/master/contracts/your-module-openapi.yaml`
5. Register routes in `src/server.ts`

### Extending IAM

Common extensions:
- **Email Verification**: Add email confirmation flow
- **Password Reset**: Implement forgot password feature
- **Social Auth**: Add OAuth2 providers (Google, GitHub)
- **2FA**: Implement two-factor authentication
- **Role-Based Access Control (RBAC)**: Add roles and permissions
- **Account Deletion**: Implement soft/hard delete

See `specs/master/spec.md` edge cases for additional considerations.

## Architecture Documentation

For detailed architecture diagrams and domain model:
- **Data Model**: [data-model.md](./data-model.md)
- **API Contracts**: [contracts/iam-openapi.yaml](./contracts/iam-openapi.yaml)
- **Technical Research**: [research.md](./research.md)
- **Implementation Plan**: [plan.md](./plan.md)

## Support

- **Issues**: [GitHub Issues](https://github.com/yourorg/rest-api-starter/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourorg/rest-api-starter/discussions)
- **Email**: support@example.com

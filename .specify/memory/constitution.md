<!--
SYNC IMPACT REPORT
==================
Version Change: 1.0.0 → 1.1.0
Modified Principles:
  - I. REST API Level 3 → Enhanced with OpenAPI documentation requirement
Added Principles:
  - VI. Domain-Driven Design (DDD)
  - VII. CQRS and Event-Driven Architecture
Added Sections: N/A (amendments to existing sections)
Removed Sections: N/A
Templates Requiring Updates:
  ✅ plan-template.md - Constitution Check section ready for DDD/CQRS validation
  ✅ spec-template.md - Key Entities section aligns with DDD aggregate concepts
  ✅ tasks-template.md - Task organization supports event-driven patterns
Follow-up TODOs: None
-->

# REST API Starter Constitution

## Core Principles

### I. REST API Level 3 (Richardson Maturity Model)

All APIs MUST comply with REST Level 3 (RMM) requirements:

- **Resources**: Every endpoint represents a resource or collection with consistent URI patterns (`/resources`, `/resources/{id}`)
- **HTTP Verbs**: Standard HTTP methods MUST be used correctly (GET for retrieval, POST for creation, PUT for full updates, PATCH for partial updates, DELETE for removal)
- **Hypermedia Controls (HATEOAS)**: Responses MUST include hypermedia links to related resources and available actions, enabling client discoverability
- **Content Negotiation**: Support `application/json` as default, with extensibility for additional media types via Accept headers
- **Standard Status Codes**: Use appropriate HTTP status codes (2xx success, 4xx client errors, 5xx server errors) with meaningful error responses

**Rationale**: REST Level 3 provides self-documenting APIs that are easier to consume, maintain, and evolve. Hypermedia controls decouple client-server implementations and enable API versioning strategies.

### II. Modular Architecture with Public Facades

Code MUST be organized into independent modules with clear boundaries:

- **Module Independence**: Each module MUST be self-contained with its own models, services, and logic
- **Facade Pattern**: Every module MUST expose a single public facade class/interface that serves as the only entry point
- **Private Implementation**: Internal module components (services, repositories, helpers) MUST be private and inaccessible outside the module
- **Dependency Injection**: Modules communicate only through injected facade interfaces, never through direct imports of internal components
- **No Circular Dependencies**: Module dependency graph MUST be acyclic

**Rationale**: Public facades enforce encapsulation, reduce coupling, enable independent testing and deployment, and make refactoring safer by limiting blast radius of changes.

### III. Clean, Readable, Maintainable Code (NON-NEGOTIABLE)

Code quality is paramount and NON-NEGOTIABLE:

- **Single Responsibility**: Every class, function, and module has one clear purpose
- **Descriptive Naming**: Names reveal intent without requiring comments (e.g., `getUserByEmail`, not `get`)
- **Small Functions**: Functions MUST do one thing well; aim for <20 lines per function
- **DRY Principle**: Duplication MUST be eliminated through abstraction
- **Explicit Over Implicit**: Favor clarity over cleverness; avoid magic strings, numbers, or obscure patterns
- **Type Safety**: Use strong typing where available; avoid `any` types in TypeScript/similar languages

**Rationale**: Clean code reduces cognitive load, accelerates onboarding, minimizes bugs, and ensures long-term maintainability as the codebase scales.

### IV. HATEOAS Implementation Standards

Hypermedia As The Engine Of Application State MUST be implemented consistently:

- **Link Relations**: Use standard IANA link relations (`self`, `next`, `prev`, `collection`) and document custom relations
- **Action Discovery**: Include available actions in responses based on current resource state and user permissions
- **URI Templates**: Support RFC 6570 URI templates for parameterized links where appropriate
- **Link Format**: Use HAL (application/hal+json) or JSON:API format for consistent hypermedia representation
- **State Transitions**: Links MUST reflect valid state transitions (e.g., only show "cancel" link for orders that can be canceled)

**Rationale**: Proper HATEOAS implementation enables client autonomy, reduces coupling to URI structures, supports dynamic workflows, and simplifies API evolution.

### V. Observability and Debugging

Systems MUST be observable and debuggable in production:

- **Structured Logging**: All modules MUST log operations with structured context (request ID, user ID, module, operation)
- **HTTP Request Logging**: Log all incoming requests (method, path, status, duration) with correlation IDs
- **Error Context**: Exceptions MUST include actionable context (what failed, why, relevant IDs/parameters)
- **Metrics**: Expose key metrics (request rates, error rates, latency percentiles) for monitoring
- **Health Checks**: Implement `/health` and `/ready` endpoints following standardized formats

**Rationale**: Production debugging requires comprehensive observability. Structured logs enable quick root cause analysis, and metrics provide early warning of degradation.

### VI. Domain-Driven Design (DDD)

Application architecture MUST follow domain-driven design principles:

- **Ubiquitous Language**: Code, models, and documentation MUST use the same business domain terminology consistently
- **Bounded Contexts**: Each module represents a bounded context with clear domain boundaries
- **Aggregates**: Domain entities MUST be organized into aggregates with a single aggregate root controlling consistency
- **Value Objects**: Immutable value objects MUST be used for concepts without identity (e.g., Address, Money, DateRange)
- **Domain Services**: Business logic that doesn't naturally fit in entities MUST be encapsulated in domain services
- **Repository Pattern**: Aggregate persistence MUST go through repositories that abstract storage details
- **Domain Events**: State changes within aggregates MUST be expressed as domain events

**Rationale**: DDD aligns technical implementation with business domain, improves communication between technical and domain experts, and creates maintainable systems that evolve with business requirements.

### VII. CQRS and Event-Driven Architecture

Separate read and write operations with event-driven patterns:

- **Command-Query Separation**: Write operations (Commands) MUST be separate from read operations (Queries)
- **Command Handlers**: Each command MUST have a dedicated handler that enforces business rules and emits events
- **Query Handlers**: Queries MUST return DTOs optimized for specific read use cases without side effects
- **Event Sourcing (Optional)**: For critical aggregates, consider storing events as the source of truth
- **Domain Events**: All state changes MUST publish domain events for internal consistency and integration
- **Event Handlers**: Asynchronous event handlers MUST process domain events for eventual consistency across bounded contexts
- **Event Schema Versioning**: Events MUST be versioned, and handlers MUST support backward compatibility

**Rationale**: CQRS enables independent scaling of reads and writes, simplifies complex business logic, supports eventual consistency across bounded contexts, and provides audit trails through events.

## API Design Standards

All REST APIs built in this project MUST conform to:

### Resource Naming
- Use plural nouns for collections: `/users`, `/orders`, `/products`
- Use clear hierarchies for nested resources: `/users/{userId}/orders`
- Avoid verbs in URIs (verbs come from HTTP methods, not paths)
- Use kebab-case for multi-word resources: `/payment-methods`

### Request/Response Formats
- Request bodies MUST be JSON with `Content-Type: application/json`
- Response bodies MUST include hypermedia links in consistent format
- Date/times MUST use ISO 8601 format with timezone (e.g., `2025-10-07T12:34:56Z`)
- Pagination MUST use cursor or offset-based patterns with links to `next`/`prev` pages

### Error Handling
- Client errors (4xx) MUST return Problem Details (RFC 7807) or equivalent structured format
- Error responses MUST include: error code, human-readable message, field-level validation errors (if applicable)
- Server errors (5xx) MUST NOT leak internal implementation details

### Versioning
- API version in URI path: `/v1/users`, `/v2/users`
- Maintain backward compatibility within major versions
- Deprecation warnings via `Sunset` header (RFC 8594) before removal

## Development Workflow

### Code Quality Gates
- All code MUST pass linting and formatting checks before commit
- Pull requests MUST be reviewed by at least one team member
- Facade interfaces MUST be reviewed for necessity and clarity
- Complexity MUST be justified: any deviation from simplicity requires documented rationale

### Testing Requirements
- Unit tests MUST cover all public facade methods
- Integration tests MUST verify inter-module communication through facades
- Contract tests MUST validate API responses conform to REST Level 3 and include correct hypermedia links
- All tests MUST pass before merging to main branch

### Documentation (NON-NEGOTIABLE)
- Every module's facade MUST have interface documentation
- **OpenAPI 3.x Specification**: ALL REST endpoints MUST be documented in OpenAPI format with:
  - Complete request/response schemas including hypermedia links
  - Example requests and responses for each endpoint
  - Error response schemas for all error codes
  - Authentication and authorization requirements
  - Generated documentation MUST be served at `/api-docs` or equivalent
- README MUST include quickstart instructions and architecture diagram showing module boundaries
- **Domain Model Documentation**: Document bounded contexts, aggregates, and ubiquitous language in domain glossary
- **Event Catalog**: Maintain catalog of all domain events with schemas, producers, and consumers

## Governance

This constitution supersedes all other development practices and conventions. Any changes to this document require:

1. **Proposal**: Document the proposed change and rationale
2. **Review**: Team consensus on the change
3. **Migration Plan**: If existing code is affected, provide migration strategy
4. **Approval**: Merge constitutional amendment to main branch

All development artifacts (specs, plans, tasks, pull requests) MUST be verified for compliance with this constitution. Violations MUST be either corrected or explicitly justified in a Complexity Tracking table.

When complexity is necessary (e.g., breaking facade pattern for performance), document:
- What principle is violated
- Why the violation is necessary
- What simpler alternatives were rejected and why

**Version**: 1.1.0 | **Ratified**: 2025-10-07 | **Last Amended**: 2025-10-07

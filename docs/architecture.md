# BatchPilot Architecture

## Overview

BatchPilot is a **modular monolith** — a single deployable application composed of well-bounded Maven modules. It is not a microservices architecture. All modules compile into one Spring Boot JAR via `batchpilot-app`.

The platform provides Dagster-like workflow orchestration on top of Spring Batch, with AI-assisted operations via Spring AI and an internal MCP tool layer.

## Ownership

- **Backend** (`/backend`): owned by Cursor — architecture, API, persistence, runtime
- **Frontend** (`/frontend`): owned by Codex — Angular UI consuming `/api/v1`

## Design Principles

1. **Single runnable module** — only `batchpilot-app` contains a `@SpringBootApplication` and the Spring Boot Maven plugin.
2. **Downward dependencies only** — higher layers depend on lower layers; no circular references.
3. **Profile-based infrastructure** — H2 for dev/test, PostgreSQL for UAT/prod.
4. **API-first** — REST endpoints documented via OpenAPI; frontend consumes the same contract.

## Persistence

BatchPilot uses **Spring Data JDBC** (not JPA) for MVP persistence:

- Entities map to relational tables via `@Table` annotations
- Repositories extend `CrudRepository` / `ListCrudRepository`
- Optimistic locking via `@Version` on mutable aggregate roots (`lockVersion` field)
- Schema managed by Flyway migrations in `batchpilot-app`
- Flyway DDL uses quoted lowercase identifiers so H2 dev/test and PostgreSQL uat/prod align with Spring Data JDBC SQL

### Internal metadata database vs external datasources

| Role | Technology | Profiles | Purpose |
|------|------------|----------|---------|
| **Internal metadata DB** | H2 (dev/test) or PostgreSQL (uat/prod) | `dev`, `test`, `uat`, `prod` | Stores workflows, runs, datasource *definitions*, AI provider config, MCP audit logs, Spring Batch metadata |
| **External datasources** | Registered via API (`POSTGRES`, `MYSQL`, `SNOWFLAKE`, etc.) | N/A — connector types | Connections that batch/transform steps use at execution time; not the app’s own persistence store |

H2 is only the embedded metadata database for local development and automated tests. Customer or warehouse databases are modeled as `DataSourceConnection` records, not as replacements for the internal H2/PostgreSQL app database.

Mutable aggregate roots with audit fields and optimistic locking:

| Entity | `createdAt` | `updatedAt` | `lockVersion` | Notes |
|--------|-------------|-------------|---------------|-------|
| `WorkflowDefinition` | yes | yes | yes | `version` is business version, separate from lock |
| `DataSourceConnection` | yes | yes | yes | |
| `ModelProviderConfig` | yes | yes | yes | |

## Module Responsibilities

### Foundation

| Module | Package | Role |
|--------|---------|------|
| `batchpilot-shared` | `com.batchpilot.shared` | DTOs, enums, shared utilities, cross-cutting value objects |
| `batchpilot-core` | `com.batchpilot.core` | JDBC configuration, shared infrastructure beans |

### Capability Layer

| Module | Package | Role |
|--------|---------|------|
| `batchpilot-workflow` | `com.batchpilot.workflow` | Workflow definitions, DAG structure, dependency resolution |
| `batchpilot-runtime` | `com.batchpilot.runtime` | Execution engine — schedules and runs workflow instances |
| `batchpilot-batch` | `com.batchpilot.batch` | Spring Batch job/step configuration and launch |
| `batchpilot-datasource` | `com.batchpilot.datasource` | External datasource registration and connectivity |
| `batchpilot-ai` | `com.batchpilot.ai` | Spring AI chat/completion (Ollama, Mistral, Hugging Face) |
| `batchpilot-mcp` | `com.batchpilot.mcp` | Internal MCP tool registry and invocation |

### Application Layer

| Module | Package | Role |
|--------|---------|------|
| `batchpilot-security` | `com.batchpilot.security` | Authentication, authorization, security filters |
| `batchpilot-api` | `com.batchpilot.api` | REST controllers, request/response mapping, OpenAPI |
| `batchpilot-app` | `com.batchpilot.app` | Spring Boot entrypoint, configuration, Flyway migrations |

## Request Flow

```
Client Request
    │
    ▼
batchpilot-api (REST controller)
    │
    ├──► batchpilot-workflow (resolve workflow definition)
    │
    ├──► batchpilot-runtime (create/manage run)
    │         │
    │         ▼
    │    batchpilot-batch (execute Spring Batch job)
    │
    ├──► batchpilot-datasource (resolve connection)
    │
    ├──► batchpilot-ai (AI-assisted operations)
    │
    └──► batchpilot-mcp (tool invocation)
```

## Database Strategy

| Profile | Database | Spring Batch schema | Migration |
|---------|----------|---------------------|-----------|
| `dev` | H2 file (`./data/batchpilot-dev`) | `initialize-schema: never` (Flyway creates `BATCH_*` tables) | Flyway |
| `test` | H2 in-memory | `initialize-schema: never` | Flyway |
| `uat` | PostgreSQL | `initialize-schema: never` | Flyway |
| `prod` | PostgreSQL (env vars, no default passwords) | `initialize-schema: never` | Flyway |

Connection properties for UAT/prod are supplied via environment variables:

- `BATCHPILOT_DB_URL`
- `BATCHPILOT_DB_USER`
- `BATCHPILOT_DB_PASSWORD`

## AI Integration

Spring AI connects to configured providers (Ollama, Mistral, Hugging Face). The `batchpilot-ai` module wraps model interactions; `batchpilot-mcp` exposes structured tools that AI agents can invoke.

Default Ollama base URL: `http://localhost:11434`

Supported provider types: `OLLAMA`, `MISTRAL`, `HUGGING_FACE`

## Frontend Integration

The Angular frontend in `/frontend` (owned by Codex) communicates with `batchpilot-api` over REST. OpenAPI spec is served at `/v3/api-docs`.

## Deployment Model

```
┌─────────────────────────────────────┐
│         batchpilot-app JAR          │
│  ┌─────────┐ ┌─────────┐ ┌───────┐  │
│  │   api   │ │ runtime │ │ batch │  │
│  └─────────┘ └─────────┘ └───────┘  │
│  ┌─────────┐ ┌─────────┐ ┌───────┐  │
│  │   ai    │ │   mcp   │ │security│ │
│  └─────────┘ └─────────┘ └───────┘  │
└─────────────────────────────────────┘
         │                    │
         ▼                    ▼
    PostgreSQL             Ollama
    (uat/prod)          (optional)
```

One JAR, one process, one database schema.

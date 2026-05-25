# BatchPilot

BatchPilot is a lightweight, Dagster-like orchestration platform built on Spring Batch. It provides workflow definition, job execution, datasource management, and AI-assisted operations through Spring AI and MCP (Model Context Protocol) tools.

## Ownership

| Area | Owner | Location |
|------|-------|----------|
| Backend & repository structure | **Cursor** | `/backend` |
| Frontend | **Codex** | `/frontend` |
| Documentation | Shared | `/docs` |

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Backend | Java 21, Spring Boot 3.x, Spring Data JDBC, Spring Batch, Spring AI, Maven multi-module |
| Database | H2 (dev/test), PostgreSQL (UAT/prod), Flyway migrations |
| API | REST, OpenAPI (springdoc) |
| Frontend | Angular (owned by Codex) |

## Repository Layout

```
batchpilot/
├── docs/           # Architecture, API contracts, roadmap, AI prompts
├── backend/        # Maven modular monolith (11 modules) — Cursor
├── frontend/       # Angular application — Codex
└── .github/        # CI workflows
```

## Prerequisites

- JDK 21
- Maven 3.9+

## Quick Start

### Run the backend (dev profile — embedded H2)

```bash
cd backend
mvn -pl batchpilot-app spring-boot:run -Dspring-boot.run.profiles=dev
```

The API starts on `http://localhost:8080`. OpenAPI docs: `http://localhost:8080/swagger-ui.html`.

### Profiles

| Profile | Database | Use case |
|---------|----------|----------|
| `dev` | H2 file (`./data/batchpilot-dev`) | Local development |
| `test` | H2 in-memory | Unit/integration tests |
| `uat` | PostgreSQL | Staging / UAT |
| `prod` | PostgreSQL | Production |

Set PostgreSQL connection via environment variables:

- `BATCHPILOT_DB_URL`
- `BATCHPILOT_DB_USER`
- `BATCHPILOT_DB_PASSWORD`

## Backend Modules

| Module | Responsibility |
|--------|---------------|
| `batchpilot-shared` | Shared DTOs and utilities |
| `batchpilot-core` | Core domain models and interfaces |
| `batchpilot-workflow` | Workflow definitions and DAG logic |
| `batchpilot-runtime` | Execution engine |
| `batchpilot-batch` | Spring Batch integration |
| `batchpilot-datasource` | Datasource management |
| `batchpilot-ai` | Spring AI integration |
| `batchpilot-mcp` | MCP tool layer |
| `batchpilot-security` | Authentication and authorization |
| `batchpilot-api` | REST controllers and OpenAPI |
| `batchpilot-app` | Runnable Spring Boot application |

Only `batchpilot-app` is executable. All other modules are library JARs within the modular monolith.

## Frontend

The Angular frontend lives in `/frontend` and is owned by **Codex**. It consumes the REST API at `/api/v1`. See [frontend/README.md](frontend/README.md) for details.

## Documentation

- [Architecture](docs/architecture.md)
- [API Contract](docs/api-contract.md)
- [Roadmap](docs/roadmap.md)
- [Branching Strategy](docs/branching.md)
- [AI Prompts](docs/ai-prompts.md)
- [MCP Tools](docs/mcp-tools.md)

## License

Private repository — all rights reserved.

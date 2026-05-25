# BatchPilot

BatchPilot is a lightweight, Dagster-like orchestration platform built on Spring Batch. It provides workflow definition, job execution, datasource management, and AI-assisted operations through Spring AI and MCP (Model Context Protocol) tools.

## Ownership

| Area | Owner | Location |
|------|-------|----------|
| Backend & repository structure | **Cursor** | `/backend` |
| Frontend | **Codex** | `/frontend` |
| Documentation | Shared | `/docs` |

Lovable is not used in this project.

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Backend | Java 21, Spring Boot 3.x, Spring Data JDBC, Spring Batch, Spring AI, Maven multi-module |
| Database | H2 internal metadata (dev/test), PostgreSQL (uat/prod), Flyway migrations |
| API | REST, OpenAPI (springdoc) |
| Frontend | Angular (owned by Codex) |

**Persistence:** The MVP uses **Spring Data JDBC** (not JPA) for workflow/run/datasource metadata. H2 is the embedded metadata store for dev/test only. External databases (Postgres, MySQL, Snowflake, etc.) are registered as datasource *connector types* via the API, separate from the app’s internal DB.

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
- Node.js 20+ and npm (frontend only)
- Maven Wrapper (`backend/mvnw`) — no global Maven install required for backend builds

## Quick Start

### Build and test the backend

```bash
cd backend
./mvnw clean verify
```

### Run the backend (dev profile — embedded H2 metadata)

```bash
cd backend
./mvnw -pl batchpilot-app spring-boot:run -Dspring-boot.run.profiles=dev
```

The API starts on `http://localhost:8080`. OpenAPI docs: `http://localhost:8080/swagger-ui.html`.

After Flyway schema changes, delete `backend/data/` (or repo-root `data/`) so migrations can re-apply.

### Backend API smoke test (test profile)

Terminal 1 — start the app on port 18080:

```bash
cd backend
./mvnw -pl batchpilot-app -am package -DskipTests
java -jar batchpilot-app/target/batchpilot-app-0.1.0-SNAPSHOT.jar \
  --spring.profiles.active=test \
  --server.port=18080
```

Terminal 2 — run the smoke script (requires `curl` and `python3`; no jq):

```bash
cd backend
./scripts/smoke-test.sh
```

Optional: `BASE_URL=http://localhost:8080 ./scripts/smoke-test.sh` when testing against dev.

### Build the frontend (Codex)

```bash
cd frontend
npm ci
npm run build
```

Output: `frontend/dist/batchpilot`.

### Profiles

| Profile | Database | Use case |
|---------|----------|----------|
| `dev` | H2 file (`./data/batchpilot-dev`) | Local development |
| `test` | H2 in-memory | Unit/integration tests and manual smoke |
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
- [Backend README](backend/README.md)
- [Roadmap](docs/roadmap.md)
- [Branching Strategy](docs/branching.md)
- [AI Prompts](docs/ai-prompts.md)
- [MCP Tools](docs/mcp-tools.md)

## License

Private repository — all rights reserved.

# BatchPilot Backend

Maven multi-module modular monolith for workflow orchestration on Spring Batch.

Persistence uses **Spring Data JDBC** (not JPA). See [../docs/architecture.md](../docs/architecture.md) for details.

## Modules

| Module | Role |
|--------|------|
| `batchpilot-shared` | DTOs, enums, shared exceptions |
| `batchpilot-core` | JDBC configuration |
| `batchpilot-workflow` | WorkflowDefinition, WorkflowNode, WorkflowEdge |
| `batchpilot-runtime` | WorkflowRun, NodeRun, execution engine |
| `batchpilot-batch` | Spring Batch jobs |
| `batchpilot-datasource` | DataSourceConnection management |
| `batchpilot-ai` | ModelProviderConfig, Spring AI chat |
| `batchpilot-mcp` | MCP tools and audit log |
| `batchpilot-security` | Security configuration |
| `batchpilot-api` | REST controllers, OpenAPI |
| `batchpilot-app` | Runnable Spring Boot application |

Only `batchpilot-app` is executable.

## Prerequisites

- JDK 21
- Maven 3.9+

## Build

CI runs on push/PR to `dev` and `prod` via GitHub Actions.

```bash
cd backend
mvn verify
```

## Run (dev profile)

Uses H2 file database at `./data/batchpilot-dev` and enables H2 console.

```bash
cd backend
mvn -pl batchpilot-app spring-boot:run -Dspring-boot.run.profiles=dev
```

| Resource | URL |
|----------|-----|
| API health | http://localhost:8080/api/v1/health |
| Swagger UI | http://localhost:8080/swagger-ui.html |
| OpenAPI JSON | http://localhost:8080/v3/api-docs |
| H2 console | http://localhost:8080/h2-console |

H2 JDBC URL: `jdbc:h2:file:./data/batchpilot-dev` (user: `sa`, empty password)

## Profiles

| Profile | Database | Notes |
|---------|----------|-------|
| `dev` | H2 file (`./data/batchpilot-dev`) | H2 console enabled, batch schema auto-init |
| `test` | H2 in-memory | Used by JUnit tests |
| `uat` | PostgreSQL | Defaults to `localhost:5432/batchpilot` |
| `prod` | PostgreSQL | Requires env vars (no defaults) |

### UAT environment variables

```bash
export BATCHPILOT_DB_URL=jdbc:postgresql://localhost:5432/batchpilot
export BATCHPILOT_DB_USER=batchpilot
export BATCHPILOT_DB_PASSWORD=batchpilot
export OLLAMA_BASE_URL=http://localhost:11434
```

### Production environment variables (required)

```bash
export BATCHPILOT_DB_URL=jdbc:postgresql://host:5432/batchpilot
export BATCHPILOT_DB_USER=...
export BATCHPILOT_DB_PASSWORD=...
export OLLAMA_BASE_URL=http://ollama-host:11434
```

## API Overview

- `GET/POST/PUT/DELETE /api/v1/workflows`
- `GET/POST /api/v1/runs`, `POST /api/v1/runs/{id}/cancel`
- `GET /api/v1/jobs`
- `GET/POST/PUT/DELETE /api/v1/datasources`, `POST /api/v1/datasources/{id}/test`
- `POST /api/v1/ai/chat`, `GET/POST /api/v1/ai/providers`
- `GET /api/v1/mcp/tools`, `POST /api/v1/mcp/tools/{name}/invoke`, `GET /api/v1/mcp/audit-logs`

See [../docs/api-contract.md](../docs/api-contract.md) for full contract details.

## Sample workflow run

```bash
# Create workflow
curl -s -X POST http://localhost:8080/api/v1/workflows \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "demo",
    "description": "Sample workflow",
    "steps": [
      {"id": "step1", "name": "Sample Batch", "type": "BATCH_JOB", "dependsOn": []}
    ]
  }'

# Trigger run (replace WORKFLOW_ID)
curl -s -X POST http://localhost:8080/api/v1/runs \
  -H 'Content-Type: application/json' \
  -d '{"workflowId": "WORKFLOW_ID", "parameters": {}}'
```

## Flyway

Migrations live in `batchpilot-app/src/main/resources/db/migration/`.

Schema is applied automatically on startup for all profiles.

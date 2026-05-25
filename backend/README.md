# BatchPilot Backend

Maven multi-module modular monolith for workflow orchestration on Spring Batch.

Persistence uses **Spring Data JDBC** (not JPA). Domain tables use lowercase snake_case names; Flyway DDL quotes identifiers so H2 dev/test and PostgreSQL uat/prod match the SQL Spring Data JDBC generates. Application-assigned ids use `NewJdbcAggregate` (`Persistable`) so inserts are not mistaken for updates. H2 dev/test URLs set `DATABASE_TO_LOWER` and `CASE_INSENSITIVE_IDENTIFIERS` for compatibility with Spring Batch metadata tables (also created by Flyway). See [../docs/architecture.md](../docs/architecture.md) for details.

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
- `curl` and `python3` (for `scripts/smoke-test.sh` only)
- Maven Wrapper (`./mvnw`) — global Maven is optional

## Build and tests

CI runs on push/PR to `dev` and `prod` via GitHub Actions.

```bash
cd backend
./mvnw clean verify
```

From the repository root, `../mvnw clean verify` also works (root wrapper delegates to `backend/pom.xml`).

`ApiSmokeIntegrationTest` runs in the `test` profile and exercises health, workflows, runs (including a `BATCH_JOB` step), datasources, jobs, and MCP tools over MockMvc.

## Run (dev profile)

Uses H2 file database at `./data/batchpilot-dev` and enables H2 console.

```bash
cd backend
./mvnw -pl batchpilot-app spring-boot:run -Dspring-boot.run.profiles=dev
```

| Resource | URL |
|----------|-----|
| API health | http://localhost:8080/api/v1/health |
| Swagger UI | http://localhost:8080/swagger-ui.html |
| OpenAPI JSON | http://localhost:8080/v3/api-docs |
| H2 console | http://localhost:8080/h2-console |

**H2 console:** JDBC URL `jdbc:h2:file:./data/batchpilot-dev`, user `sa`, empty password.

**After Flyway schema changes:** delete the `data/` directory (or `data/batchpilot-dev*`) so Flyway can re-apply migrations; checksum changes on `V1__init.sql` will otherwise fail startup.

## Run (test profile, manual smoke)

In-memory H2 metadata DB; same schema as JUnit tests. Useful for smoke without touching dev data.

```bash
cd backend
./mvnw -pl batchpilot-app -am package -DskipTests
java -jar batchpilot-app/target/batchpilot-app-0.1.0-SNAPSHOT.jar \
  --spring.profiles.active=test \
  --server.port=18080
```

In another terminal:

```bash
cd backend
./scripts/smoke-test.sh
```

The script calls health, workflows, runs, datasources, jobs, and MCP endpoints; creates a sample `BATCH_JOB` workflow; triggers a run; and exits non-zero on failure. Uses `python3` stdlib JSON only (no jq). Override base URL with `BASE_URL=http://localhost:8080 ./scripts/smoke-test.sh`.

## Profiles

| Profile | Database | Notes |
|---------|----------|-------|
| `dev` | H2 file (`./data/batchpilot-dev`) | Internal metadata DB; H2 console enabled |
| `test` | H2 in-memory | JUnit, `ApiSmokeIntegrationTest`, manual jar smoke on port 18080 |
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

## Smoke curl commands

Replace `BASE` with `http://localhost:8080` (dev) or `http://localhost:18080` (test jar).

```bash
BASE=http://localhost:18080

curl -s "$BASE/api/v1/health"
curl -s "$BASE/api/v1/workflows"

curl -s -X POST "$BASE/api/v1/workflows" \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "demo",
    "description": "Sample workflow",
    "steps": [
      {"id": "step1", "name": "Sample Batch", "type": "BATCH_JOB", "dependsOn": []}
    ]
  }'

# Use workflow id from create response
curl -s -X POST "$BASE/api/v1/runs" \
  -H 'Content-Type: application/json' \
  -d '{"workflowId": "WORKFLOW_ID", "parameters": {}}'

curl -s "$BASE/api/v1/runs"
curl -s "$BASE/api/v1/datasources?page=0&size=20"
curl -s "$BASE/api/v1/jobs?page=0&size=20"
curl -s "$BASE/api/v1/mcp/tools"
```

## Sample workflow run

```bash
# Create workflow (dev on 8080)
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

Expected: run `status` is `COMPLETED` or `FAILED`, node runs are persisted, and no JDBC/SQL grammar errors.

## Flyway

Migrations live in `batchpilot-app/src/main/resources/db/migration/`.

Schema is applied automatically on startup for all profiles. Identifiers are quoted lowercase in SQL so Spring Data JDBC, H2, and PostgreSQL stay aligned. `V1__init.sql` also includes Spring Batch `BATCH_*` tables; `spring.batch.jdbc.initialize-schema` is `never` for dev/test so Flyway remains the single source of schema truth.

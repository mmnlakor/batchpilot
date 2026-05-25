# BatchPilot

BatchPilot is a workflow orchestration control plane built on **Spring Batch**. You define multi-step workflows, trigger runs, connect external data sources, and operate the platform through a REST API and an Angular UI—with optional **Spring AI** chat and **MCP** tools for automation.

![BatchPilot UI demo](frontend/public/batchpilot-demo.gif)

## What you can do

- **Design workflows** — Steps with types `BATCH_JOB`, `TRANSFORM`, and `CONDITION`, plus dependency edges between steps.
- **Run and monitor** — Trigger runs, inspect step status, timelines, and event logs in the UI.
- **Manage datasources** — Register H2, PostgreSQL, REST, S3, and other connector types; test connections from the API or UI.
- **Integrate with AI** — Chat and model provider configuration; MCP tools for scripted operations (list workflows, trigger runs, and more).

## Architecture at a glance

Single deployable **modular monolith** (not microservices): one Spring Boot JAR (`batchpilot-app`) plus a separate Angular SPA.

```
┌─────────────┐     REST /api/v1      ┌──────────────────────────────────┐
│   Angular   │ ────────────────────► │  batchpilot-app (Spring Boot)   │
│  frontend   │                       │  api · workflow · runtime · batch │
└─────────────┘                       │  datasource · ai · mcp · …       │
                                      └──────────────┬───────────────────┘
                                                     │
                              H2 (dev/test) or PostgreSQL (uat/prod)
```

**Internal metadata** (workflows, runs, datasource definitions) lives in the app database (H2 locally, PostgreSQL in uat/prod). **External datasources** are connector records your steps use at execution time—they are not the app’s own database.

Persistence uses **Spring Data JDBC** and **Flyway** (not JPA). Module boundaries and API details live in [backend/README.md](backend/README.md) and the runtime OpenAPI spec at `/swagger-ui.html`.

## Repository layout

```
batchpilot/
├── backend/     # Java 21, Maven multi-module backend
├── frontend/    # Angular 19 SPA
└── .github/     # CI workflows
```

## Prerequisites

| Tool | Version | Notes |
|------|---------|--------|
| JDK | **21** | Required for backend build and run (JDK 26 breaks Mockito tests) |
| Maven | 3.9+ | Terminal and CI; IntelliJ can use bundled Maven |
| Node.js | 20+ | Frontend only |
| npm | 9+ | Frontend only |

Optional: **Ollama** on `http://localhost:11434` for local AI features.

## Run locally (full stack)

### 1. Start the backend

**IntelliJ (recommended)**

1. Open the repo and set **Project SDK** and **Maven Runner JRE** to **JDK 21**.
2. Import `backend/pom.xml`.
3. Run `com.batchpilot.app.BatchPilotApplication` with profile **`dev`**, working directory **`backend`**.

**Terminal**

```bash
cd backend
mvn clean verify
mvn -pl batchpilot-app spring-boot:run -Dspring-boot.run.profiles=dev
```

| URL | Purpose |
|-----|---------|
| http://localhost:8080/api/v1/health | Health check |
| http://localhost:8080/swagger-ui.html | OpenAPI UI |
| http://localhost:8080/h2-console | H2 console (dev only; JDBC URL `jdbc:h2:file:./data/batchpilot-dev`, user `sa`, empty password) |

If Flyway migrations change, delete `backend/data/` and restart so schema can re-apply.

### 2. Start the frontend

```bash
cd frontend
npm ci
npm start
```

Open the app (default **http://localhost:4200**). The dev server proxies `/api` to port **8080**.

In `frontend/src/environments/environment.ts`, keep **`useMockApi: false`** to use the real backend (default). The header shows **Live API** when connected; **Mock API** only when mock mode is enabled.

### 3. Try it

1. **Dashboard** — Recent runs and operational snapshot.
2. **Workflows** / **Designer** — Create a workflow with at least one `BATCH_JOB` step.
3. **Runs** — Trigger a run and open **Details** for the run explorer (timeline + events).
4. **Data Sources** — Add a datasource and use **Test** (REST types perform an HTTP GET to the configured URL).

## Configuration profiles

| Profile | Database | Typical use |
|---------|----------|-------------|
| `dev` | H2 file (`backend/data/batchpilot-dev`) | Local development |
| `test` | H2 in-memory | Tests and `ApiSmokeIntegrationTest` |
| `uat` | PostgreSQL | Staging |
| `prod` | PostgreSQL | Production |

PostgreSQL (uat/prod):

```bash
export BATCHPILOT_DB_URL=jdbc:postgresql://host:5432/batchpilot
export BATCHPILOT_DB_USER=batchpilot
export BATCHPILOT_DB_PASSWORD=your-password
```

## Backend modules

| Module | Role |
|--------|------|
| `batchpilot-shared` | DTOs, enums, shared utilities |
| `batchpilot-core` | JDBC infrastructure |
| `batchpilot-workflow` | Workflow definitions and DAG |
| `batchpilot-runtime` | Run orchestration |
| `batchpilot-batch` | Spring Batch jobs |
| `batchpilot-datasource` | External datasource registry |
| `batchpilot-ai` | Spring AI integration |
| `batchpilot-mcp` | MCP tools and audit log |
| `batchpilot-security` | Security configuration |
| `batchpilot-api` | REST controllers and OpenAPI |
| `batchpilot-app` | Runnable application and Flyway migrations |

Only **`batchpilot-app`** is executable. Deeper backend notes: [backend/README.md](backend/README.md).

## Frontend

Angular 19, standalone components, lazy-loaded routes. Feature areas: dashboard, workflows, designer, runs, data sources, AI assistant, model providers, MCP tools, audit logs, settings.

Details: [frontend/README.md](frontend/README.md).

## CI

GitHub Actions runs `mvn -B clean verify` in `backend/` on push and pull requests to **`dev`** and **`prod`**.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Maven tests fail on “Java 26 / Byte Buddy” | Use **JDK 21** for Project SDK and Maven Runner JRE |
| API returns SQL errors on workflows | Reset dev DB: delete `backend/data/`, restart with profile `dev` |
| UI shows mock data | Set `useMockApi: false` in `environment.ts` and restart `npm start` |
| Frontend cannot reach API | Backend on **8080**; check proxy in `frontend/proxy.conf.json` |
| Flyway checksum error after pulling | Delete `backend/data/` (dev) or repair migration history in target DB |

## License

MIT

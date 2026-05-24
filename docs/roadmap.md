# BatchPilot Roadmap

## MVP Milestones

### M0 — Monorepo Scaffold (Current)

- [x] Maven multi-module backend structure
- [x] Documentation (architecture, API contract, roadmap)
- [x] Docker Compose for PostgreSQL and Ollama
- [x] GitHub Actions CI placeholders
- [x] Spring Boot application skeleton with profiles

### M1 — Workflow CRUD + H2

- [ ] Workflow domain model in `batchpilot-core`
- [ ] Workflow repository and service in `batchpilot-workflow`
- [ ] REST endpoints: `GET/POST/PUT/DELETE /api/v1/workflows`
- [ ] Flyway migration for workflow tables
- [ ] H2 dev profile end-to-end test

### M2 — Spring Batch Job Execution

- [ ] Job registration and configuration in `batchpilot-batch`
- [ ] Sample batch job (read → process → write)
- [ ] Run trigger via `POST /api/v1/runs`
- [ ] Run status polling via `GET /api/v1/runs/{id}`
- [ ] Step-level status tracking

### M3 — PostgreSQL + Flyway (UAT/Prod)

- [ ] PostgreSQL profile configuration (`uat`, `prod`)
- [ ] Complete Flyway migration set
- [ ] Docker Compose integration test against PostgreSQL
- [ ] Connection pooling (HikariCP) tuning

### M4 — Spring AI Integration

- [ ] Ollama model configuration in `batchpilot-ai`
- [ ] Chat endpoint: `POST /api/v1/ai/chat`
- [ ] Context injection from workflow/run data
- [ ] Prompt templates for common operations

### M5 — MCP Tools

- [ ] Tool registry in `batchpilot-mcp`
- [ ] Implement core tools: `list_workflows`, `trigger_job`, `get_run_status`
- [ ] Tool invocation endpoint: `POST /api/v1/mcp/tools/{name}/invoke`
- [ ] AI agent can invoke tools via chat

### M6 — Lovable Angular Micro-Frontend

- [ ] Generate Angular shell app in `/frontend`
- [ ] Workflow designer UI
- [ ] Run monitoring dashboard
- [ ] Datasource management UI
- [ ] AI chat panel
- [ ] Module federation / micro-frontend routing

## Post-MVP

| Feature | Target |
|---------|--------|
| Authentication (OAuth2 / JWT) | M7 |
| Role-based access control | M7 |
| Workflow scheduling (cron) | M8 |
| Webhook notifications | M8 |
| Multi-tenant support | M9 |
| Kubernetes deployment manifests | M9 |
| Observability (Micrometer, tracing) | M10 |

## Success Criteria (MVP)

1. Define a workflow with dependent steps via REST API.
2. Trigger a run and observe step-by-step execution status.
3. Execute a Spring Batch job as part of a workflow step.
4. Chat with AI about workflow status using MCP tools.
5. Run the full stack locally with Docker Compose + H2 or PostgreSQL.

# BatchPilot AI Prompt Strategy

This document defines prompt strategies for Cursor (backend development) and Lovable (frontend generation).

---

## Cursor — Backend Development

Use these guidelines when working on the BatchPilot backend in Cursor.

### Context Prompt (paste at start of session)

```
You are working on BatchPilot, a modular monolith Spring Boot application.

Architecture:
- 11 Maven modules under backend/
- Only batchpilot-app is runnable (@SpringBootApplication)
- Dependencies flow downward: app → api → capability modules → core → shared
- No circular dependencies between modules
- H2 for dev/test, PostgreSQL for uat/prod (Flyway migrations)
- Spring AI + Ollama for AI, batchpilot-mcp for MCP tools

Rules:
- Do not create microservices
- Put REST controllers in batchpilot-api only
- Put domain logic in the appropriate capability module
- Put shared DTOs in batchpilot-shared
- Use Java 21 features where appropriate
- Follow existing package naming: com.batchpilot.<module>
- Add Flyway migrations for schema changes
- Document new API endpoints in docs/api-contract.md
```

### Module-Specific Prompts

**Adding a workflow feature:**

```
Implement in batchpilot-workflow (domain/service) and batchpilot-api (controller).
Use batchpilot-core for repository interfaces.
Add Flyway migration in batchpilot-app/src/main/resources/db/migration/.
Update docs/api-contract.md with new endpoints.
```

**Adding a batch job:**

```
Implement job configuration in batchpilot-batch.
Wire launch through batchpilot-runtime.
Expose trigger via batchpilot-api POST /api/v1/runs.
Do not put @Configuration classes in batchpilot-app unless they are app-level only.
```

**Adding AI capability:**

```
Implement in batchpilot-ai using Spring AI abstractions.
Configure Ollama via application.yml (spring.ai.ollama.base-url).
If exposing as MCP tool, register in batchpilot-mcp.
Update docs/mcp-tools.md.
```

**Adding security:**

```
Implement filters and config in batchpilot-security.
Do not add security annotations in batchpilot-api controllers until M7.
Keep security module independent of batchpilot-api.
```

---

## Lovable — Frontend Generation

Use this prompt when generating the Angular micro-frontend in `/frontend`.

### Initial Generation Prompt

```
Create an Angular 19+ application for BatchPilot, a workflow orchestration platform.

Requirements:
- Micro-frontend architecture (module federation ready)
- Consume REST API at http://localhost:8080/api/v1
- OpenAPI spec available at http://localhost:8080/v3/api-docs

Pages:
1. Dashboard — overview of recent runs, success/failure counts
2. Workflows — list, create, edit workflow definitions with step DAG visualization
3. Runs — list and detail view with step-by-step status
4. Datasources — register and test external datasources
5. AI Chat — sidebar panel for AI-assisted operations

Design:
- Clean, modern dashboard UI
- Dark mode support
- Responsive layout
- Use Angular Material or Tailwind CSS

API endpoints (see docs/api-contract.md in repo):
- GET/POST /api/v1/workflows
- GET/POST /api/v1/runs
- GET/POST /api/v1/datasources
- POST /api/v1/ai/chat
- GET /api/v1/mcp/tools

Do not implement backend logic. Generate frontend only in /frontend directory.
Use environment files for API base URL configuration.
```

### Iteration Prompts

**Add workflow designer:**

```
Add a visual workflow designer page to the BatchPilot Angular app.
Use a node-graph library (e.g., ngx-graph or similar).
Each node represents a workflow step with type (BATCH_JOB, TRANSFORM, CONDITION).
Support drag-and-drop and dependency edges (dependsOn).
Save via POST /api/v1/workflows.
```

**Add run monitoring:**

```
Add a run detail page showing real-time step status.
Poll GET /api/v1/runs/{id} every 2 seconds while status is RUNNING.
Show step timeline with status badges (PENDING, RUNNING, COMPLETED, FAILED).
Add cancel button calling POST /api/v1/runs/{id}/cancel.
```

---

## Prompt Maintenance

- Update this file when new modules or major features are added.
- Keep Cursor context prompt in sync with actual module structure.
- Keep Lovable prompt aligned with docs/api-contract.md.

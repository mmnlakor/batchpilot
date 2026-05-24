# BatchPilot Frontend

This directory is reserved for the Angular micro-frontend application.

## Status

**Not yet generated.** The frontend will be created by [Lovable](https://lovable.dev) in a future milestone (M6).

## Expected Architecture

- **Framework:** Angular 19+
- **Pattern:** Micro-frontend architecture (module federation ready)
- **API integration:** REST via `/api/v1` (see [docs/api-contract.md](../docs/api-contract.md))
- **OpenAPI spec:** `http://localhost:8080/v3/api-docs`

## Planned Pages

1. **Dashboard** — overview of recent runs and success/failure metrics
2. **Workflows** — list, create, and edit workflow definitions with DAG visualization
3. **Runs** — list and detail views with step-by-step execution status
4. **Datasources** — register and test external datasources
5. **AI Chat** — sidebar panel for AI-assisted operations

## Generation Instructions

When ready, use the Lovable prompt from [docs/ai-prompts.md](../docs/ai-prompts.md) to generate the Angular app in this directory.

Do not hand-author frontend code here until Lovable generation is complete.

## Local Development (after generation)

```bash
cd frontend
npm install
npm start
```

The dev server will proxy API requests to `http://localhost:8080`.

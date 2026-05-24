# BatchPilot API Contract

Base URL: `/api/v1`

OpenAPI spec (runtime): `/v3/api-docs`

All endpoints below are placeholders. Request/response shapes will be refined as modules are implemented.

---

## Workflows

### `GET /api/v1/workflows`

List all workflow definitions.

**Response 200:**

```json
{
  "content": [
    {
      "id": "uuid",
      "name": "string",
      "description": "string",
      "version": 1,
      "status": "DRAFT | ACTIVE | ARCHIVED",
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z"
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 0
}
```

### `POST /api/v1/workflows`

Create a workflow definition.

**Request:**

```json
{
  "name": "string",
  "description": "string",
  "steps": [
    {
      "id": "string",
      "name": "string",
      "type": "BATCH_JOB | TRANSFORM | CONDITION",
      "dependsOn": ["step-id"]
    }
  ]
}
```

**Response 201:** Workflow object (same shape as list item + `steps`).

### `GET /api/v1/workflows/{id}`

Retrieve a single workflow by ID.

**Response 200:** Workflow object with steps.

### `PUT /api/v1/workflows/{id}`

Update a workflow definition.

**Response 200:** Updated workflow object.

### `DELETE /api/v1/workflows/{id}`

Archive a workflow.

**Response 204:** No content.

---

## Jobs

### `GET /api/v1/jobs`

List registered Spring Batch jobs.

**Response 200:**

```json
{
  "content": [
    {
      "id": "uuid",
      "name": "string",
      "workflowId": "uuid",
      "stepName": "string",
      "status": "REGISTERED"
    }
  ]
}
```

### `POST /api/v1/jobs`

Register a new batch job against a workflow step.

**Request:**

```json
{
  "name": "string",
  "workflowId": "uuid",
  "stepName": "string",
  "jobConfiguration": {}
}
```

**Response 201:** Job object.

---

## Runs

### `GET /api/v1/runs`

List workflow execution runs.

**Query params:** `workflowId`, `status`, `page`, `size`

**Response 200:**

```json
{
  "content": [
    {
      "id": "uuid",
      "workflowId": "uuid",
      "status": "PENDING | RUNNING | COMPLETED | FAILED | CANCELLED",
      "startedAt": "2026-01-01T00:00:00Z",
      "completedAt": "2026-01-01T00:00:00Z",
      "steps": [
        {
          "stepId": "string",
          "status": "PENDING | RUNNING | COMPLETED | FAILED | SKIPPED",
          "batchJobExecutionId": 123
        }
      ]
    }
  ]
}
```

### `POST /api/v1/runs`

Trigger a workflow run.

**Request:**

```json
{
  "workflowId": "uuid",
  "parameters": {}
}
```

**Response 202:**

```json
{
  "id": "uuid",
  "workflowId": "uuid",
  "status": "PENDING"
}
```

### `GET /api/v1/runs/{id}`

Get run status and step details.

**Response 200:** Run object.

### `POST /api/v1/runs/{id}/cancel`

Cancel a running workflow.

**Response 200:** Updated run object with `status: CANCELLED`.

---

## Datasources

### `GET /api/v1/datasources`

List registered datasources.

**Response 200:**

```json
{
  "content": [
    {
      "id": "uuid",
      "name": "string",
      "type": "POSTGRESQL | MYSQL | H2 | CSV | S3",
      "status": "ACTIVE | INACTIVE",
      "createdAt": "2026-01-01T00:00:00Z"
    }
  ]
}
```

### `POST /api/v1/datasources`

Register a datasource.

**Request:**

```json
{
  "name": "string",
  "type": "POSTGRESQL",
  "connectionProperties": {
    "url": "string",
    "username": "string",
    "password": "string"
  }
}
```

**Response 201:** Datasource object (password masked).

### `POST /api/v1/datasources/{id}/test`

Test datasource connectivity.

**Response 200:**

```json
{
  "success": true,
  "message": "Connection successful",
  "latencyMs": 42
}
```

---

## AI

### `POST /api/v1/ai/chat`

Send a chat completion request.

**Request:**

```json
{
  "messages": [
    { "role": "user", "content": "Explain the latest failed run for workflow X" }
  ],
  "model": "llama3",
  "tools": ["list_workflows", "get_run_status"]
}
```

**Response 200:**

```json
{
  "id": "uuid",
  "model": "llama3",
  "message": {
    "role": "assistant",
    "content": "string"
  },
  "toolCalls": []
}
```

---

## MCP Tools

### `GET /api/v1/mcp/tools`

List available internal MCP tools.

**Response 200:**

```json
{
  "tools": [
    {
      "name": "list_workflows",
      "description": "List all workflow definitions",
      "inputSchema": {}
    }
  ]
}
```

### `POST /api/v1/mcp/tools/{name}/invoke`

Invoke an MCP tool.

**Request:**

```json
{
  "arguments": {}
}
```

**Response 200:**

```json
{
  "result": {},
  "error": null
}
```

---

## Health & Metadata

### `GET /actuator/health`

Spring Boot Actuator health check.

### `GET /v3/api-docs`

OpenAPI 3 specification (JSON).

### `GET /swagger-ui.html`

Swagger UI for interactive API exploration.

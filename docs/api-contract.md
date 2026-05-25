# BatchPilot API Contract

Base URL: `/api/v1`

OpenAPI spec (runtime): `/v3/api-docs`  
Swagger UI: `/swagger-ui.html`

All collection endpoints return `PageResponse<T>`:

```json
{
  "content": [],
  "page": 0,
  "size": 20,
  "totalElements": 0
}
```

Query parameters `page` (default `0`) and `size` (default `20`) apply to paginated endpoints.

---

## Workflows

### `GET /api/v1/workflows`

List workflow definitions.

**Query params:** `status` (optional), `page`, `size`

**Response 200:** `PageResponse<WorkflowResponse>`

```json
{
  "content": [
    {
      "id": "uuid",
      "name": "string",
      "description": "string",
      "version": 1,
      "status": "DRAFT | ACTIVE | ARCHIVED",
      "steps": [
        {
          "id": "step-id",
          "name": "string",
          "type": "BATCH_JOB | TRANSFORM | CONDITION",
          "dependsOn": ["other-step-id"]
        }
      ],
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z"
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 1
}
```

Note: `version` is the workflow business version. Optimistic locking uses a separate `lockVersion` column in persistence and is not exposed in API responses.

### `POST /api/v1/workflows`

Create a workflow definition.

**Request:**

```json
{
  "name": "string",
  "description": "string",
  "steps": [
    {
      "id": "step-id",
      "name": "string",
      "type": "BATCH_JOB",
      "dependsOn": []
    }
  ]
}
```

**Response 201:** `WorkflowResponse`

### `GET /api/v1/workflows/{id}`

Retrieve a single workflow.

**Response 200:** `WorkflowResponse`

### `PUT /api/v1/workflows/{id}`

Update a workflow definition. Increments business `version`.

**Request:** Same shape as create.

**Response 200:** `WorkflowResponse`

### `DELETE /api/v1/workflows/{id}`

Archive a workflow (sets status to `ARCHIVED`).

**Response 204:** No content.

---

## Runs

### `GET /api/v1/runs`

List workflow execution runs.

**Query params:** `workflowId` (optional), `status` (optional), `page`, `size`

**Response 200:** `PageResponse<RunResponse>`

```json
{
  "content": [
    {
      "id": "uuid",
      "workflowId": "uuid",
      "status": "RUNNING | COMPLETED | FAILED | CANCELLED",
      "startedAt": "2026-01-01T00:00:00Z",
      "completedAt": "2026-01-01T00:00:00Z",
      "steps": [
        {
          "stepId": "step-id",
          "status": "PENDING | RUNNING | COMPLETED | FAILED",
          "batchJobExecutionId": 123,
          "errorMessage": null
        }
      ]
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 1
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

**Response 202:** `RunResponse`

If any node fails during execution, run `status` is `FAILED`. If all nodes complete, `status` is `COMPLETED`.

### `GET /api/v1/runs/{id}`

Get run status and step details.

**Response 200:** `RunResponse`

### `POST /api/v1/runs/{id}/cancel`

Cancel a running workflow.

**Response 200:** `RunResponse` with `status: CANCELLED`

---

## Jobs

### `GET /api/v1/jobs`

List registered Spring Batch jobs.

**Query params:** `page`, `size`

**Response 200:** `PageResponse<JobResponse>`

```json
{
  "content": [
    {
      "id": "sampleBatchJob",
      "name": "sampleBatchJob",
      "workflowId": null,
      "stepName": "sampleBatchStep",
      "status": "REGISTERED"
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 1
}
```

---

## Datasources

### `GET /api/v1/datasources`

List registered datasources.

**Query params:** `page`, `size`

**Response 200:** `PageResponse<DatasourceResponse>`

```json
{
  "content": [
    {
      "id": "uuid",
      "name": "string",
      "type": "H2 | POSTGRESQL | ORACLE | MYSQL | SQLSERVER | REST | FILE | S3",
      "status": "ACTIVE | INACTIVE",
      "connectionProperties": {
        "url": "jdbc:postgresql://localhost/db",
        "username": "user",
        "password": "****"
      },
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z"
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 1
}
```

Secret fields (`password`, `secret`, `apiKey`, `token`, etc.) are masked as `****` in responses.

### `GET /api/v1/datasources/{id}`

**Response 200:** `DatasourceResponse`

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

**Response 201:** `DatasourceResponse` (secrets masked)

### `PUT /api/v1/datasources/{id}`

Update a datasource.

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

**Response 200:** `DatasourceResponse`

### `DELETE /api/v1/datasources/{id}`

Deactivate a datasource (sets status to `INACTIVE`).

**Response 204:** No content.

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
  "toolCalls": [
    {
      "name": "list_workflows",
      "arguments": {}
    }
  ]
}
```

### `GET /api/v1/ai/providers`

List configured model providers.

**Query params:** `page`, `size`

**Response 200:** `PageResponse<ModelProviderConfigResponse>`

```json
{
  "content": [
    {
      "id": "uuid",
      "name": "Local Ollama",
      "providerType": "OLLAMA | MISTRAL | HUGGING_FACE",
      "modelName": "llama3",
      "baseUrl": "http://localhost:11434",
      "properties": {},
      "active": true,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z"
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 1
}
```

### `POST /api/v1/ai/providers`

Register a model provider configuration.

**Request:**

```json
{
  "name": "Local Ollama",
  "providerType": "OLLAMA",
  "modelName": "llama3",
  "baseUrl": "http://localhost:11434",
  "properties": {}
}
```

**Response 201:** `ModelProviderConfigResponse`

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

### `GET /api/v1/mcp/audit-logs`

List MCP tool invocation audit logs.

**Query params:** `page`, `size`

**Response 200:** `PageResponse<McpAuditLogResponse>`

```json
{
  "content": [
    {
      "id": "uuid",
      "toolName": "list_workflows",
      "arguments": "{}",
      "result": "{}",
      "errorMessage": null,
      "invokedAt": "2026-01-01T00:00:00Z"
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 1
}
```

---

## Health & Metadata

### `GET /api/v1/health`

Application health check.

### `GET /actuator/health`

Spring Boot Actuator health check.

### `GET /v3/api-docs`

OpenAPI 3 specification (JSON).

### `GET /swagger-ui.html`

Swagger UI for interactive API exploration.

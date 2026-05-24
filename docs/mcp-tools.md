# BatchPilot MCP Tools

BatchPilot exposes internal MCP (Model Context Protocol) tools that AI agents can invoke to interact with the platform programmatically.

Tools are registered in `batchpilot-mcp` and exposed via REST at `/api/v1/mcp/tools`.

---

## Planned Tools

### `list_workflows`

List all workflow definitions.

**Input schema:**

```json
{
  "type": "object",
  "properties": {
    "status": {
      "type": "string",
      "enum": ["DRAFT", "ACTIVE", "ARCHIVED"],
      "description": "Filter by workflow status"
    },
    "page": {
      "type": "integer",
      "description": "Page number (0-based)"
    },
    "size": {
      "type": "integer",
      "description": "Page size"
    }
  }
}
```

**Output:** Paginated list of workflow summaries.

---

### `get_workflow`

Retrieve a single workflow definition with steps.

**Input schema:**

```json
{
  "type": "object",
  "required": ["workflowId"],
  "properties": {
    "workflowId": {
      "type": "string",
      "description": "Workflow UUID"
    }
  }
}
```

**Output:** Full workflow object including step DAG.

---

### `trigger_job`

Trigger a workflow run.

**Input schema:**

```json
{
  "type": "object",
  "required": ["workflowId"],
  "properties": {
    "workflowId": {
      "type": "string",
      "description": "Workflow UUID to execute"
    },
    "parameters": {
      "type": "object",
      "description": "Optional run parameters"
    }
  }
}
```

**Output:** Run object with `id` and `status: PENDING`.

---

### `get_run_status`

Get the status of a workflow run.

**Input schema:**

```json
{
  "type": "object",
  "required": ["runId"],
  "properties": {
    "runId": {
      "type": "string",
      "description": "Run UUID"
    }
  }
}
```

**Output:** Run object with step-level status details.

---

### `list_runs`

List workflow runs with optional filters.

**Input schema:**

```json
{
  "type": "object",
  "properties": {
    "workflowId": {
      "type": "string",
      "description": "Filter by workflow"
    },
    "status": {
      "type": "string",
      "enum": ["PENDING", "RUNNING", "COMPLETED", "FAILED", "CANCELLED"]
    },
    "page": { "type": "integer" },
    "size": { "type": "integer" }
  }
}
```

**Output:** Paginated list of runs.

---

### `query_datasource`

Execute a read-only query against a registered datasource.

**Input schema:**

```json
{
  "type": "object",
  "required": ["datasourceId", "query"],
  "properties": {
    "datasourceId": {
      "type": "string",
      "description": "Datasource UUID"
    },
    "query": {
      "type": "string",
      "description": "SQL SELECT query (read-only)"
    },
    "limit": {
      "type": "integer",
      "description": "Max rows to return (default 100)"
    }
  }
}
```

**Output:**

```json
{
  "columns": ["col1", "col2"],
  "rows": [["val1", "val2"]],
  "rowCount": 1
}
```

---

### `generate_workflow_draft`

Use AI to generate a workflow definition draft from a natural language description.

**Input schema:**

```json
{
  "type": "object",
  "required": ["description"],
  "properties": {
    "description": {
      "type": "string",
      "description": "Natural language description of the desired workflow"
    }
  }
}
```

**Output:** Draft workflow object (not persisted — user must review and save).

---

## Tool Registration Pattern

Each tool in `batchpilot-mcp` follows this pattern:

```java
@Component
public class ListWorkflowsTool implements McpTool {

    @Override
    public String getName() {
        return "list_workflows";
    }

    @Override
    public JsonSchema getInputSchema() { ... }

    @Override
    public Object invoke(Map<String, Object> arguments) { ... }
}
```

Tools are auto-discovered via Spring component scanning and registered at application startup.

---

## Security Considerations

- `query_datasource` enforces read-only SQL (SELECT only).
- `trigger_job` requires appropriate authorization (future M7).
- Tool invocation is logged for audit purposes.
- AI agents should not have direct database access — all data access goes through MCP tools.

---

## Implementation Status

| Tool | Status | Module |
|------|--------|--------|
| `list_workflows` | Planned | batchpilot-mcp |
| `get_workflow` | Planned | batchpilot-mcp |
| `trigger_job` | Planned | batchpilot-mcp |
| `get_run_status` | Planned | batchpilot-mcp |
| `list_runs` | Planned | batchpilot-mcp |
| `query_datasource` | Planned | batchpilot-mcp |
| `generate_workflow_draft` | Planned | batchpilot-mcp |

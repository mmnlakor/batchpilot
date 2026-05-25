package com.batchpilot.shared.dto.mcp;

import java.time.Instant;

public record McpAuditLogResponse(
    String id,
    String toolName,
    String arguments,
    String result,
    String errorMessage,
    Instant invokedAt
) {
}

package com.batchpilot.shared.dto.mcp;

public record McpToolInvokeResponse(
    Object result,
    String error
) {
}

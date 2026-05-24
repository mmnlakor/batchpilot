package com.batchpilot.shared.dto.mcp;

import java.util.Map;

public record McpToolInfo(
    String name,
    String description,
    Map<String, Object> inputSchema
) {
}

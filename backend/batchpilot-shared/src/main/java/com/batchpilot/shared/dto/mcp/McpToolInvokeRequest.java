package com.batchpilot.shared.dto.mcp;

import java.util.Map;

public record McpToolInvokeRequest(
    Map<String, Object> arguments
) {
}

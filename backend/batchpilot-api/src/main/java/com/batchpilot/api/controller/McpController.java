package com.batchpilot.api.controller;

import com.batchpilot.mcp.service.McpToolService;
import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.mcp.McpAuditLogResponse;
import com.batchpilot.shared.dto.mcp.McpToolInfo;
import com.batchpilot.shared.dto.mcp.McpToolInvokeRequest;
import com.batchpilot.shared.dto.mcp.McpToolInvokeResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/mcp")
@RequiredArgsConstructor
@Tag(name = "MCP Tools")
public class McpController {

    private final McpToolService mcpToolService;

    @GetMapping("/tools")
    public Map<String, List<McpToolInfo>> listTools() {
        return Map.of("tools", mcpToolService.listTools());
    }

    @PostMapping("/tools/{name}/invoke")
    public McpToolInvokeResponse invoke(@PathVariable String name, @RequestBody McpToolInvokeRequest request) {
        return mcpToolService.invoke(name, request.arguments());
    }

    @GetMapping("/audit-logs")
    public PageResponse<McpAuditLogResponse> listAuditLogs(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return mcpToolService.listAuditLogs(page, size);
    }
}

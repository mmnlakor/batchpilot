package com.batchpilot.mcp.service;

import com.batchpilot.mcp.domain.McpToolAuditLog;
import com.batchpilot.mcp.repository.McpToolAuditLogRepository;
import com.batchpilot.mcp.tool.McpTool;
import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.mcp.McpAuditLogResponse;
import com.batchpilot.shared.dto.mcp.McpToolInfo;
import com.batchpilot.shared.dto.mcp.McpToolInvokeResponse;
import com.batchpilot.shared.exception.ResourceNotFoundException;
import com.batchpilot.shared.util.PageUtils;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class McpToolService {

    private final List<McpTool> tools;
    private final McpToolAuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    public List<McpToolInfo> listTools() {
        return tools.stream()
            .map(tool -> new McpToolInfo(tool.getName(), tool.getDescription(), tool.getInputSchema()))
            .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<McpAuditLogResponse> listAuditLogs(int page, int size) {
        List<McpAuditLogResponse> all = auditLogRepository.findAll().stream()
            .sorted(Comparator.comparing(McpToolAuditLog::getInvokedAt).reversed())
            .map(this::toResponse)
            .toList();
        return PageUtils.paginate(all, page, size);
    }

    @Transactional
    public McpToolInvokeResponse invoke(String name, Map<String, Object> arguments) {
        Map<String, McpTool> toolMap = tools.stream()
            .collect(Collectors.toMap(McpTool::getName, Function.identity()));

        McpTool tool = toolMap.get(name);
        if (tool == null) {
            throw new ResourceNotFoundException("McpTool", name);
        }

        String auditId = UUID.randomUUID().toString();
        Instant invokedAt = Instant.now();
        Object result = null;
        String error = null;

        try {
            result = tool.invoke(arguments != null ? arguments : Map.of());
            auditLogRepository.save(McpToolAuditLog.builder()
                .id(auditId)
                .toolName(name)
                .arguments(toJson(arguments))
                .result(toJson(result))
                .invokedAt(invokedAt)
                .build());
            return new McpToolInvokeResponse(result, null);
        } catch (Exception ex) {
            error = ex.getMessage();
            auditLogRepository.save(McpToolAuditLog.builder()
                .id(auditId)
                .toolName(name)
                .arguments(toJson(arguments))
                .errorMessage(error)
                .invokedAt(invokedAt)
                .build());
            return new McpToolInvokeResponse(null, error);
        }
    }

    private McpAuditLogResponse toResponse(McpToolAuditLog log) {
        return new McpAuditLogResponse(
            log.getId(),
            log.getToolName(),
            log.getArguments(),
            log.getResult(),
            log.getErrorMessage(),
            log.getInvokedAt()
        );
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException ex) {
            return String.valueOf(value);
        }
    }
}

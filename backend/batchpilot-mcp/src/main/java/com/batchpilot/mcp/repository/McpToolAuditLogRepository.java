package com.batchpilot.mcp.repository;

import com.batchpilot.mcp.domain.McpToolAuditLog;
import org.springframework.data.repository.ListCrudRepository;

public interface McpToolAuditLogRepository extends ListCrudRepository<McpToolAuditLog, String> {
}

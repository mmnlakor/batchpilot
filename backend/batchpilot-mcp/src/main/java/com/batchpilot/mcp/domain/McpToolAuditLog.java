package com.batchpilot.mcp.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table("mcp_tool_audit_log")
public class McpToolAuditLog {

    @Id
    private String id;
    private String toolName;
    private String arguments;
    private String result;
    private String errorMessage;
    private Instant invokedAt;
}

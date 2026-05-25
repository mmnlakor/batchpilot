package com.batchpilot.mcp.domain;

import com.batchpilot.core.domain.NewJdbcAggregate;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

import java.time.Instant;

@Data
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@Table("mcp_tool_audit_log")
public class McpToolAuditLog extends NewJdbcAggregate<String> {

    @Id
    private String id;
    private String toolName;
    private String arguments;
    private String result;
    private String errorMessage;
    private Instant invokedAt;
}

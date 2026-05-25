package com.batchpilot.workflow.domain;

import com.batchpilot.core.domain.NewJdbcAggregate;
import com.batchpilot.shared.enums.NodeType;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

@Data
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@Table("workflow_node")
public class WorkflowNode extends NewJdbcAggregate<String> {

    @Id
    private String id;
    private String workflowId;
    private String nodeKey;
    private String name;
    private NodeType type;
    private String configuration;
}

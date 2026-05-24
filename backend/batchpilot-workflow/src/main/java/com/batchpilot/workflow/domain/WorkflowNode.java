package com.batchpilot.workflow.domain;

import com.batchpilot.shared.enums.NodeType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table("workflow_node")
public class WorkflowNode {

    @Id
    private String id;
    private String workflowId;
    private String nodeKey;
    private String name;
    private NodeType type;
    private String configuration;
}

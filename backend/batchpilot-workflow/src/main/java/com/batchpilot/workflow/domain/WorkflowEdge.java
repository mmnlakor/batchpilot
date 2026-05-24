package com.batchpilot.workflow.domain;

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
@Table("workflow_edge")
public class WorkflowEdge {

    @Id
    private String id;
    private String workflowId;
    private String sourceNodeKey;
    private String targetNodeKey;
}

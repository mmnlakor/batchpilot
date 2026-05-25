package com.batchpilot.workflow.domain;

import com.batchpilot.core.domain.NewJdbcAggregate;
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
@Table("workflow_edge")
public class WorkflowEdge extends NewJdbcAggregate<String> {

    @Id
    private String id;
    private String workflowId;
    private String sourceNodeKey;
    private String targetNodeKey;
}

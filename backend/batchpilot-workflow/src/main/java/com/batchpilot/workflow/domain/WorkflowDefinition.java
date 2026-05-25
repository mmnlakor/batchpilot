package com.batchpilot.workflow.domain;

import com.batchpilot.shared.enums.WorkflowStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Version;
import org.springframework.data.relational.core.mapping.Table;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table("workflow_definition")
public class WorkflowDefinition {

    @Id
    private String id;
    private String name;
    private String description;
    /** Business version of the workflow definition (not the optimistic lock). */
    private int version;
    private WorkflowStatus status;
    private Instant createdAt;
    private Instant updatedAt;
    @Version
    private Long lockVersion;
}

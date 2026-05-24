package com.batchpilot.runtime.domain;

import com.batchpilot.shared.enums.RunStatus;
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
@Table("workflow_run")
public class WorkflowRun {

    @Id
    private String id;
    private String workflowId;
    private RunStatus status;
    private String parameters;
    private Instant startedAt;
    private Instant completedAt;
}

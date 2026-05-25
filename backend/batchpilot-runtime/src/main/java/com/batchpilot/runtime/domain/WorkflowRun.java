package com.batchpilot.runtime.domain;

import com.batchpilot.core.domain.NewJdbcAggregate;
import com.batchpilot.shared.enums.RunStatus;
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
@Table("workflow_run")
public class WorkflowRun extends NewJdbcAggregate<String> {

    @Id
    private String id;
    private String workflowId;
    private RunStatus status;
    private String parameters;
    private Instant startedAt;
    private Instant completedAt;
}

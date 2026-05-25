package com.batchpilot.runtime.domain;

import com.batchpilot.core.domain.NewJdbcAggregate;
import com.batchpilot.shared.enums.NodeRunStatus;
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
@Table("node_run")
public class NodeRun extends NewJdbcAggregate<String> {

    @Id
    private String id;
    private String workflowRunId;
    private String nodeKey;
    private NodeRunStatus status;
    private Long batchJobExecutionId;
    private String errorMessage;
    private Instant startedAt;
    private Instant completedAt;
}

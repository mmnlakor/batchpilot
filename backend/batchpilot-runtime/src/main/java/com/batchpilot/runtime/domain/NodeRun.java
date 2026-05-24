package com.batchpilot.runtime.domain;

import com.batchpilot.shared.enums.NodeRunStatus;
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
@Table("node_run")
public class NodeRun {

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

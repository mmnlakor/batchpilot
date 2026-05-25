package com.batchpilot.shared.dto.run;

import com.batchpilot.shared.enums.NodeRunStatus;

import java.time.Instant;

public record NodeRunResponse(
    String stepId,
    NodeRunStatus status,
    Long batchJobExecutionId,
    String errorMessage,
    Instant startedAt,
    Instant completedAt
) {
}

package com.batchpilot.shared.dto.run;

import com.batchpilot.shared.enums.NodeRunStatus;

public record NodeRunResponse(
    String stepId,
    NodeRunStatus status,
    Long batchJobExecutionId,
    String errorMessage
) {
}

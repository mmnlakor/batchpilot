package com.batchpilot.shared.dto.run;

import com.batchpilot.shared.enums.RunStatus;

import java.time.Instant;
import java.util.List;

public record RunResponse(
    String id,
    String workflowId,
    RunStatus status,
    Instant startedAt,
    Instant completedAt,
    List<NodeRunResponse> steps
) {
}

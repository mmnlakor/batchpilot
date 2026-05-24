package com.batchpilot.shared.dto.workflow;

import com.batchpilot.shared.enums.WorkflowStatus;

import java.time.Instant;
import java.util.List;

public record WorkflowResponse(
    String id,
    String name,
    String description,
    int version,
    WorkflowStatus status,
    List<WorkflowStepDto> steps,
    Instant createdAt,
    Instant updatedAt
) {
}

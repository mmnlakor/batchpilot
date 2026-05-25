package com.batchpilot.shared.dto.job;

public record JobResponse(
    String id,
    String name,
    String workflowId,
    String stepName,
    String status
) {
}

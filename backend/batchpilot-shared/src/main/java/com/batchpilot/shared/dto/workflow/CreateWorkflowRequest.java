package com.batchpilot.shared.dto.workflow;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record CreateWorkflowRequest(
    @NotBlank String name,
    String description,
    @NotNull List<WorkflowStepDto> steps
) {
}

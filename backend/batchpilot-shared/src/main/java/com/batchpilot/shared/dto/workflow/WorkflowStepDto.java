package com.batchpilot.shared.dto.workflow;

import com.batchpilot.shared.enums.NodeType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record WorkflowStepDto(
    @NotBlank String id,
    @NotBlank String name,
    @NotNull NodeType type,
    List<String> dependsOn
) {
}

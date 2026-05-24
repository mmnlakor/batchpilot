package com.batchpilot.shared.dto.run;

import jakarta.validation.constraints.NotBlank;

import java.util.Map;

public record TriggerRunRequest(
    @NotBlank String workflowId,
    Map<String, Object> parameters
) {
}

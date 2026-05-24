package com.batchpilot.shared.dto.ai;

import com.batchpilot.shared.enums.ModelProviderType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

public record ModelProviderConfigRequest(
    @NotBlank String name,
    @NotNull ModelProviderType providerType,
    @NotBlank String modelName,
    String baseUrl,
    Map<String, String> properties
) {
}

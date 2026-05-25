package com.batchpilot.shared.dto.ai;

import com.batchpilot.shared.enums.ModelProviderType;

import java.time.Instant;
import java.util.Map;

public record ModelProviderConfigResponse(
    String id,
    String name,
    ModelProviderType providerType,
    String modelName,
    String baseUrl,
    Map<String, String> properties,
    boolean active,
    Instant createdAt,
    Instant updatedAt
) {
}

package com.batchpilot.shared.dto.datasource;

import com.batchpilot.shared.enums.DatasourceType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

public record CreateDatasourceRequest(
    @NotBlank String name,
    @NotNull DatasourceType type,
    @NotNull Map<String, String> connectionProperties
) {
}

package com.batchpilot.shared.dto.datasource;

import com.batchpilot.shared.enums.DatasourceStatus;
import com.batchpilot.shared.enums.DatasourceType;

import java.time.Instant;
import java.util.Map;

public record DatasourceResponse(
    String id,
    String name,
    DatasourceType type,
    DatasourceStatus status,
    Map<String, String> connectionProperties,
    Instant createdAt,
    Instant updatedAt
) {
}

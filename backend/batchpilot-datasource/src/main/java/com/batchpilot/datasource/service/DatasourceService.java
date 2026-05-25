package com.batchpilot.datasource.service;

import com.batchpilot.datasource.domain.DataSourceConnection;
import com.batchpilot.datasource.repository.DataSourceConnectionRepository;
import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.datasource.CreateDatasourceRequest;
import com.batchpilot.shared.dto.datasource.DatasourceResponse;
import com.batchpilot.shared.dto.datasource.UpdateDatasourceRequest;
import com.batchpilot.shared.enums.DatasourceStatus;
import com.batchpilot.shared.enums.DatasourceType;
import com.batchpilot.shared.exception.ResourceNotFoundException;
import com.batchpilot.shared.util.PageUtils;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Connection;
import java.sql.DriverManager;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DatasourceService {

    private static final Set<String> SECRET_KEYS = Set.of(
        "password", "secret", "apikey", "api_key", "token", "accesskey", "access_key"
    );

    private final DataSourceConnectionRepository repository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public PageResponse<DatasourceResponse> list(int page, int size) {
        List<DatasourceResponse> all = repository.findAll().stream().map(this::toResponse).toList();
        return PageUtils.paginate(all, page, size);
    }

    @Transactional(readOnly = true)
    public DatasourceResponse getById(String id) {
        return repository.findById(id)
            .map(this::toResponse)
            .orElseThrow(() -> new ResourceNotFoundException("Datasource", id));
    }

    @Transactional
    public DatasourceResponse create(CreateDatasourceRequest request) {
        Instant now = Instant.now();
        DataSourceConnection connection = DataSourceConnection.builder()
            .id(UUID.randomUUID().toString())
            .name(request.name())
            .type(request.type())
            .status(DatasourceStatus.ACTIVE)
            .connectionProperties(toJson(request.connectionProperties()))
            .createdAt(now)
            .updatedAt(now)
            .build();
        repository.save(connection);
        return toResponse(connection);
    }

    @Transactional
    public DatasourceResponse update(String id, UpdateDatasourceRequest request) {
        DataSourceConnection existing = repository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Datasource", id));

        existing.setName(request.name());
        existing.setType(request.type());
        existing.setConnectionProperties(toJson(request.connectionProperties()));
        existing.setUpdatedAt(Instant.now());
        repository.save(existing);
        return toResponse(existing);
    }

    @Transactional
    public void deactivate(String id) {
        DataSourceConnection existing = repository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Datasource", id));
        existing.setStatus(DatasourceStatus.INACTIVE);
        existing.setUpdatedAt(Instant.now());
        repository.save(existing);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> testConnection(String id) {
        DataSourceConnection connection = repository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Datasource", id));

        if (connection.getType() == DatasourceType.REST || connection.getType() == DatasourceType.FILE
            || connection.getType() == DatasourceType.S3) {
            return Map.of("success", true, "message", "Connectivity check not required for type " + connection.getType(), "latencyMs", 0);
        }

        Map<String, String> props = fromJson(connection.getConnectionProperties());
        String url = props.get("url");
        String username = props.get("username");
        String password = props.getOrDefault("password", "");

        if (url == null || url.isBlank()) {
            return Map.of("success", false, "message", "Missing url in connection properties", "latencyMs", 0);
        }

        long start = System.currentTimeMillis();
        try (Connection jdbc = DriverManager.getConnection(url, username, password)) {
            long latency = System.currentTimeMillis() - start;
            return Map.of("success", true, "message", "Connection successful", "latencyMs", latency);
        } catch (Exception ex) {
            return Map.of("success", false, "message", ex.getMessage(), "latencyMs", System.currentTimeMillis() - start);
        }
    }

    private DatasourceResponse toResponse(DataSourceConnection connection) {
        Map<String, String> props = fromJson(connection.getConnectionProperties());
        return new DatasourceResponse(
            connection.getId(),
            connection.getName(),
            connection.getType(),
            connection.getStatus(),
            maskSecrets(props),
            connection.getCreatedAt(),
            connection.getUpdatedAt()
        );
    }

    private Map<String, String> maskSecrets(Map<String, String> properties) {
        Map<String, String> masked = new HashMap<>();
        properties.forEach((key, value) -> {
            if (isSecretKey(key)) {
                masked.put(key, "****");
            } else {
                masked.put(key, value);
            }
        });
        return masked;
    }

    private boolean isSecretKey(String key) {
        return SECRET_KEYS.contains(key.toLowerCase().replace("-", "_"));
    }

    private String toJson(Map<String, String> map) {
        try {
            return objectMapper.writeValueAsString(map);
        } catch (JsonProcessingException ex) {
            throw new IllegalArgumentException("Invalid connection properties");
        }
    }

    private Map<String, String> fromJson(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (JsonProcessingException ex) {
            return Map.of();
        }
    }
}

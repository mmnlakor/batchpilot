package com.batchpilot.datasource.service;

import com.batchpilot.datasource.domain.DataSourceConnection;
import com.batchpilot.datasource.repository.DataSourceConnectionRepository;
import com.batchpilot.shared.dto.datasource.CreateDatasourceRequest;
import com.batchpilot.shared.dto.datasource.DatasourceResponse;
import com.batchpilot.shared.enums.DatasourceStatus;
import com.batchpilot.shared.exception.ResourceNotFoundException;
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
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DatasourceService {

    private final DataSourceConnectionRepository repository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<DatasourceResponse> list() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public DatasourceResponse getById(String id) {
        return repository.findById(id)
            .map(this::toResponse)
            .orElseThrow(() -> new ResourceNotFoundException("Datasource", id));
    }

    @Transactional
    public DatasourceResponse create(CreateDatasourceRequest request) {
        DataSourceConnection connection = DataSourceConnection.builder()
            .id(UUID.randomUUID().toString())
            .name(request.name())
            .type(request.type())
            .status(DatasourceStatus.ACTIVE)
            .connectionProperties(toJson(request.connectionProperties()))
            .createdAt(Instant.now())
            .build();
        repository.save(connection);
        return toResponse(connection);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> testConnection(String id) {
        DataSourceConnection connection = repository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Datasource", id));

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
            connection.getCreatedAt()
        );
    }

    private Map<String, String> maskSecrets(Map<String, String> properties) {
        Map<String, String> masked = new HashMap<>(properties);
        if (masked.containsKey("password")) {
            masked.put("password", "****");
        }
        return masked;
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

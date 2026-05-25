package com.batchpilot.datasource.service;

import com.batchpilot.datasource.domain.DataSourceConnection;
import com.batchpilot.datasource.repository.DataSourceConnectionRepository;
import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.datasource.CreateDatasourceRequest;
import com.batchpilot.shared.dto.datasource.DatasourceResponse;
import com.batchpilot.shared.dto.datasource.UpdateDatasourceRequest;
import com.batchpilot.shared.enums.DatasourceStatus;
import com.batchpilot.shared.enums.DatasourceType;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DatasourceServiceTest {

    @Mock
    private DataSourceConnectionRepository repository;

    private ObjectMapper objectMapper;

    @InjectMocks
    private DatasourceService datasourceService;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        datasourceService = new DatasourceService(repository, objectMapper);
    }

    @Test
    void createMasksPasswordInResponse() {
        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        CreateDatasourceRequest request = new CreateDatasourceRequest(
            "prod-db",
            DatasourceType.POSTGRESQL,
            Map.of("url", "jdbc:postgresql://localhost/db", "username", "user", "password", "secret")
        );

        DatasourceResponse response = datasourceService.create(request);

        assertThat(response.connectionProperties().get("password")).isEqualTo("****");
        assertThat(response.connectionProperties().get("url")).contains("postgresql");
        assertThat(response.status()).isEqualTo(DatasourceStatus.ACTIVE);
    }

    @Test
    void listReturnsPaginatedResults() {
        Instant now = Instant.now();
        when(repository.findAll()).thenReturn(List.of(
            DataSourceConnection.builder()
                .id("ds-1")
                .name("one")
                .type(DatasourceType.H2)
                .status(DatasourceStatus.ACTIVE)
                .connectionProperties("{\"url\":\"jdbc:h2:mem:test\"}")
                .createdAt(now)
                .updatedAt(now)
                .build()
        ));

        PageResponse<DatasourceResponse> page = datasourceService.list(0, 20);

        assertThat(page.content()).hasSize(1);
        assertThat(page.totalElements()).isEqualTo(1);
    }

    @Test
    void updateChangesFields() {
        Instant now = Instant.now();
        DataSourceConnection existing = DataSourceConnection.builder()
            .id("ds-1")
            .name("old")
            .type(DatasourceType.H2)
            .status(DatasourceStatus.ACTIVE)
            .connectionProperties("{\"url\":\"jdbc:h2:mem:old\"}")
            .createdAt(now)
            .updatedAt(now)
            .build();
        when(repository.findById("ds-1")).thenReturn(Optional.of(existing));
        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        UpdateDatasourceRequest request = new UpdateDatasourceRequest(
            "new-name",
            DatasourceType.MYSQL,
            Map.of("url", "jdbc:mysql://localhost/db", "password", "pw")
        );

        DatasourceResponse response = datasourceService.update("ds-1", request);

        assertThat(response.name()).isEqualTo("new-name");
        assertThat(response.type()).isEqualTo(DatasourceType.MYSQL);
        assertThat(response.connectionProperties().get("password")).isEqualTo("****");
    }

    @Test
    void testConnectionRestPerformsHttpGet() throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(0), 0);
        server.createContext("/health", exchange -> {
            byte[] body = "{\"status\":\"UP\"}".getBytes();
            exchange.sendResponseHeaders(200, body.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(body);
            }
        });
        server.start();
        int port = server.getAddress().getPort();

        try {
            Instant now = Instant.now();
            DataSourceConnection existing = DataSourceConnection.builder()
                .id("ds-rest")
                .name("health-api")
                .type(DatasourceType.REST)
                .status(DatasourceStatus.ACTIVE)
                .connectionProperties("{\"url\":\"http://127.0.0.1:" + port + "/health\"}")
                .createdAt(now)
                .updatedAt(now)
                .build();
            when(repository.findById("ds-rest")).thenReturn(Optional.of(existing));

            Map<String, Object> result = datasourceService.testConnection("ds-rest");

            assertThat(result.get("success")).isEqualTo(true);
            assertThat(result.get("message").toString()).contains("HTTP 200");
            assertThat(result.get("message").toString()).contains("UP");
            assertThat((Long) result.get("latencyMs")).isGreaterThanOrEqualTo(0L);
        } finally {
            server.stop(0);
        }
    }

    @Test
    void deactivateMarksDatasourceInactive() {
        Instant now = Instant.now();
        DataSourceConnection existing = DataSourceConnection.builder()
            .id("ds-1")
            .name("one")
            .type(DatasourceType.REST)
            .status(DatasourceStatus.ACTIVE)
            .connectionProperties("{}")
            .createdAt(now)
            .updatedAt(now)
            .build();
        when(repository.findById("ds-1")).thenReturn(Optional.of(existing));
        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        datasourceService.deactivate("ds-1");

        ArgumentCaptor<DataSourceConnection> captor = ArgumentCaptor.forClass(DataSourceConnection.class);
        verify(repository).save(captor.capture());
        assertThat(captor.getValue().getStatus()).isEqualTo(DatasourceStatus.INACTIVE);
    }
}

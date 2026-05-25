package com.batchpilot.api.controller;

import com.batchpilot.datasource.service.DatasourceService;
import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.datasource.CreateDatasourceRequest;
import com.batchpilot.shared.dto.datasource.DatasourceResponse;
import com.batchpilot.shared.dto.datasource.UpdateDatasourceRequest;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/datasources")
@RequiredArgsConstructor
@Tag(name = "Datasources")
public class DatasourceController {

    private final DatasourceService datasourceService;

    @GetMapping
    public PageResponse<DatasourceResponse> list(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return datasourceService.list(page, size);
    }

    @GetMapping("/{id}")
    public DatasourceResponse get(@PathVariable String id) {
        return datasourceService.getById(id);
    }

    @PostMapping
    public ResponseEntity<DatasourceResponse> create(@Valid @RequestBody CreateDatasourceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(datasourceService.create(request));
    }

    @PutMapping("/{id}")
    public DatasourceResponse update(@PathVariable String id, @Valid @RequestBody UpdateDatasourceRequest request) {
        return datasourceService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivate(@PathVariable String id) {
        datasourceService.deactivate(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/test")
    public Map<String, Object> test(@PathVariable String id) {
        return datasourceService.testConnection(id);
    }
}

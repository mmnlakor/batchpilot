package com.batchpilot.api.controller;

import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.run.RunResponse;
import com.batchpilot.shared.dto.run.TriggerRunRequest;
import com.batchpilot.shared.enums.RunStatus;
import com.batchpilot.runtime.service.RuntimeService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/runs")
@RequiredArgsConstructor
@Tag(name = "Runs")
public class RunController {

    private final RuntimeService runtimeService;

    @GetMapping
    public PageResponse<RunResponse> list(
        @RequestParam(required = false) String workflowId,
        @RequestParam(required = false) RunStatus status,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return runtimeService.list(workflowId, status, page, size);
    }

    @GetMapping("/{id}")
    public RunResponse get(@PathVariable String id) {
        return runtimeService.getById(id);
    }

    @PostMapping
    public ResponseEntity<RunResponse> trigger(@Valid @RequestBody TriggerRunRequest request) {
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(runtimeService.trigger(request));
    }

    @PostMapping("/{id}/cancel")
    public RunResponse cancel(@PathVariable String id) {
        return runtimeService.cancel(id);
    }
}

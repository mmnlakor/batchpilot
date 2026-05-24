package com.batchpilot.api.controller;

import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.workflow.CreateWorkflowRequest;
import com.batchpilot.shared.dto.workflow.WorkflowResponse;
import com.batchpilot.shared.enums.WorkflowStatus;
import com.batchpilot.workflow.service.WorkflowService;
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

@RestController
@RequestMapping("/api/v1/workflows")
@RequiredArgsConstructor
@Tag(name = "Workflows")
public class WorkflowController {

    private final WorkflowService workflowService;

    @GetMapping
    public PageResponse<WorkflowResponse> list(
        @RequestParam(required = false) WorkflowStatus status,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return workflowService.list(status, page, size);
    }

    @GetMapping("/{id}")
    public WorkflowResponse get(@PathVariable String id) {
        return workflowService.getById(id);
    }

    @PostMapping
    public ResponseEntity<WorkflowResponse> create(@Valid @RequestBody CreateWorkflowRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(workflowService.create(request));
    }

    @PutMapping("/{id}")
    public WorkflowResponse update(@PathVariable String id, @Valid @RequestBody CreateWorkflowRequest request) {
        return workflowService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> archive(@PathVariable String id) {
        workflowService.archive(id);
        return ResponseEntity.noContent().build();
    }
}

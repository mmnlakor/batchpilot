package com.batchpilot.runtime.service;

import com.batchpilot.batch.service.BatchJobLauncher;
import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.run.NodeRunResponse;
import com.batchpilot.shared.dto.run.RunResponse;
import com.batchpilot.shared.dto.run.TriggerRunRequest;
import com.batchpilot.shared.enums.NodeRunStatus;
import com.batchpilot.shared.enums.NodeType;
import com.batchpilot.shared.enums.RunStatus;
import com.batchpilot.shared.exception.BatchPilotException;
import com.batchpilot.shared.exception.ResourceNotFoundException;
import com.batchpilot.shared.util.PageUtils;
import com.batchpilot.runtime.domain.NodeRun;
import com.batchpilot.runtime.domain.WorkflowRun;
import com.batchpilot.runtime.repository.NodeRunRepository;
import com.batchpilot.runtime.repository.WorkflowRunRepository;
import com.batchpilot.workflow.domain.WorkflowNode;
import com.batchpilot.workflow.service.WorkflowService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RuntimeService {

    private final WorkflowRunRepository runRepository;
    private final NodeRunRepository nodeRunRepository;
    private final WorkflowService workflowService;
    private final BatchJobLauncher batchJobLauncher;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public PageResponse<RunResponse> list(String workflowId, RunStatus status, int page, int size) {
        List<RunResponse> all = runRepository.findAll().stream()
            .filter(run -> workflowId == null || workflowId.equals(run.getWorkflowId()))
            .filter(run -> status == null || status == run.getStatus())
            .map(this::toResponse)
            .toList();
        return PageUtils.paginate(all, page, size);
    }

    @Transactional(readOnly = true)
    public RunResponse getById(String id) {
        WorkflowRun run = runRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Run", id));
        return toResponse(run);
    }

    @Transactional
    public RunResponse trigger(TriggerRunRequest request) {
        workflowService.getById(request.workflowId());

        Instant now = Instant.now();
        String runId = UUID.randomUUID().toString();

        WorkflowRun run = WorkflowRun.builder()
            .id(runId)
            .workflowId(request.workflowId())
            .status(RunStatus.RUNNING)
            .parameters(toJson(request.parameters()))
            .startedAt(now)
            .build();
        runRepository.save(run);

        List<WorkflowNode> nodes = workflowService.getNodes(request.workflowId());
        List<NodeRun> nodeRuns = new ArrayList<>();

        for (WorkflowNode node : nodes) {
            NodeRun nodeRun = NodeRun.builder()
                .id(UUID.randomUUID().toString())
                .workflowRunId(runId)
                .nodeKey(node.getNodeKey())
                .status(NodeRunStatus.PENDING)
                .build();
            nodeRuns.add(nodeRun);
        }
        nodeRunRepository.saveAll(nodeRuns);

        boolean anyFailed = executeNodes(nodes, nodeRuns);

        run.setStatus(anyFailed ? RunStatus.FAILED : RunStatus.COMPLETED);
        run.setCompletedAt(Instant.now());
        runRepository.save(run);

        return getById(runId);
    }

    @Transactional
    public RunResponse cancel(String id) {
        WorkflowRun run = runRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Run", id));

        if (run.getStatus() == RunStatus.COMPLETED || run.getStatus() == RunStatus.CANCELLED) {
            throw new BatchPilotException("INVALID_STATE", "Run cannot be cancelled in status: " + run.getStatus());
        }

        run.setStatus(RunStatus.CANCELLED);
        run.setCompletedAt(Instant.now());
        runRepository.save(run);
        return getById(id);
    }

    boolean executeNodes(List<WorkflowNode> nodes, List<NodeRun> nodeRuns) {
        boolean anyFailed = false;

        for (int i = 0; i < nodes.size(); i++) {
            WorkflowNode node = nodes.get(i);
            NodeRun nodeRun = nodeRuns.get(i);
            nodeRun.setStatus(NodeRunStatus.RUNNING);
            nodeRun.setStartedAt(Instant.now());
            nodeRunRepository.save(nodeRun);

            try {
                if (node.getType() == NodeType.BATCH_JOB) {
                    Long executionId = batchJobLauncher.launchSampleJob(nodeRun.getWorkflowRunId(), node.getNodeKey());
                    nodeRun.setBatchJobExecutionId(executionId);
                }
                nodeRun.setStatus(NodeRunStatus.COMPLETED);
            } catch (Exception ex) {
                nodeRun.setStatus(NodeRunStatus.FAILED);
                nodeRun.setErrorMessage(ex.getMessage());
                anyFailed = true;
            }

            nodeRun.setCompletedAt(Instant.now());
            nodeRunRepository.save(nodeRun);
        }

        return anyFailed;
    }

    private RunResponse toResponse(WorkflowRun run) {
        List<NodeRunResponse> steps = nodeRunRepository.findByWorkflowRunId(run.getId()).stream()
            .map(nodeRun -> new NodeRunResponse(
                nodeRun.getNodeKey(),
                nodeRun.getStatus(),
                nodeRun.getBatchJobExecutionId(),
                nodeRun.getErrorMessage(),
                nodeRun.getStartedAt(),
                nodeRun.getCompletedAt()
            ))
            .toList();

        return new RunResponse(
            run.getId(),
            run.getWorkflowId(),
            run.getStatus(),
            run.getStartedAt(),
            run.getCompletedAt(),
            steps
        );
    }

    private String toJson(Map<String, Object> parameters) {
        if (parameters == null || parameters.isEmpty()) {
            return "{}";
        }
        try {
            return objectMapper.writeValueAsString(parameters);
        } catch (JsonProcessingException ex) {
            throw new BatchPilotException("INVALID_JSON", "Failed to serialize run parameters");
        }
    }
}

package com.batchpilot.runtime.service;

import com.batchpilot.batch.service.BatchJobLauncher;
import com.batchpilot.runtime.domain.NodeRun;
import com.batchpilot.runtime.domain.WorkflowRun;
import com.batchpilot.runtime.repository.NodeRunRepository;
import com.batchpilot.runtime.repository.WorkflowRunRepository;
import com.batchpilot.shared.dto.workflow.WorkflowResponse;
import com.batchpilot.shared.enums.WorkflowStatus;
import com.batchpilot.shared.dto.run.RunResponse;
import com.batchpilot.shared.dto.run.TriggerRunRequest;
import com.batchpilot.shared.enums.NodeRunStatus;
import com.batchpilot.shared.enums.NodeType;
import com.batchpilot.shared.enums.RunStatus;
import com.batchpilot.workflow.domain.WorkflowNode;
import com.batchpilot.workflow.service.WorkflowService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RuntimeServiceTest {

    @Mock
    private WorkflowRunRepository runRepository;

    @Mock
    private NodeRunRepository nodeRunRepository;

    @Mock
    private WorkflowService workflowService;

    @Mock
    private BatchJobLauncher batchJobLauncher;

    @InjectMocks
    private RuntimeService runtimeService;

    @BeforeEach
    void setUp() {
        runtimeService = new RuntimeService(
            runRepository,
            nodeRunRepository,
            workflowService,
            batchJobLauncher,
            new ObjectMapper()
        );
    }

    @Test
    void triggerMarksRunFailedWhenNodeFails() throws Exception {
        when(workflowService.getById("wf-1")).thenReturn(new WorkflowResponse(
            "wf-1", "demo", "desc", 1, WorkflowStatus.DRAFT, List.of(), Instant.now(), Instant.now()
        ));
        when(workflowService.getNodes("wf-1")).thenReturn(List.of(
            WorkflowNode.builder()
                .id("node-1")
                .workflowId("wf-1")
                .nodeKey("step1")
                .name("Step 1")
                .type(NodeType.BATCH_JOB)
                .configuration("{}")
                .build()
        ));
        when(runRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(nodeRunRepository.saveAll(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(nodeRunRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(nodeRunRepository.findByWorkflowRunId(anyString())).thenReturn(List.of(
            NodeRun.builder()
                .id("nr-1")
                .workflowRunId("run-1")
                .nodeKey("step1")
                .status(NodeRunStatus.FAILED)
                .errorMessage("boom")
                .startedAt(Instant.now())
                .completedAt(Instant.now())
                .build()
        ));
        when(runRepository.findById(anyString())).thenAnswer(invocation -> {
            String runId = invocation.getArgument(0);
            return Optional.of(WorkflowRun.builder()
                .id(runId)
                .workflowId("wf-1")
                .status(RunStatus.FAILED)
                .parameters("{}")
                .startedAt(Instant.now())
                .completedAt(Instant.now())
                .build());
        });
        doThrow(new RuntimeException("boom"))
            .when(batchJobLauncher).launchSampleJob(anyString(), anyString());

        RunResponse response = runtimeService.trigger(new TriggerRunRequest("wf-1", Map.of()));

        assertThat(response.status()).isEqualTo(RunStatus.FAILED);
        assertThat(response.steps()).hasSize(1);
        assertThat(response.steps().getFirst().status()).isEqualTo(NodeRunStatus.FAILED);
    }

    @Test
    void executeNodesReturnsTrueWhenAnyNodeFails() throws Exception {
        WorkflowNode node = WorkflowNode.builder()
            .nodeKey("step1")
            .type(NodeType.BATCH_JOB)
            .build();
        NodeRun nodeRun = NodeRun.builder()
            .id("nr-1")
            .workflowRunId("run-1")
            .nodeKey("step1")
            .status(NodeRunStatus.PENDING)
            .build();

        when(nodeRunRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        doThrow(new RuntimeException("boom"))
            .when(batchJobLauncher).launchSampleJob(anyString(), anyString());

        boolean anyFailed = runtimeService.executeNodes(List.of(node), List.of(nodeRun));

        assertThat(anyFailed).isTrue();
        assertThat(nodeRun.getStatus()).isEqualTo(NodeRunStatus.FAILED);
    }
}

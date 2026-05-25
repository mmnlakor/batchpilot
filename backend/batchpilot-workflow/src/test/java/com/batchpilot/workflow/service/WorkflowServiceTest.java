package com.batchpilot.workflow.service;

import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.workflow.CreateWorkflowRequest;
import com.batchpilot.shared.dto.workflow.WorkflowResponse;
import com.batchpilot.shared.dto.workflow.WorkflowStepDto;
import com.batchpilot.shared.enums.NodeType;
import com.batchpilot.shared.enums.WorkflowStatus;
import com.batchpilot.shared.exception.ResourceNotFoundException;
import com.batchpilot.workflow.domain.WorkflowDefinition;
import com.batchpilot.workflow.repository.WorkflowDefinitionRepository;
import com.batchpilot.workflow.repository.WorkflowEdgeRepository;
import com.batchpilot.workflow.repository.WorkflowNodeRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WorkflowServiceTest {

    @Mock
    private WorkflowDefinitionRepository definitionRepository;

    @Mock
    private WorkflowNodeRepository nodeRepository;

    @Mock
    private WorkflowEdgeRepository edgeRepository;

    @InjectMocks
    private WorkflowService workflowService;

    @Test
    void createPersistsWorkflowAndReturnsResponse() {
        when(definitionRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(definitionRepository.findById(anyString())).thenAnswer(invocation -> {
            String id = invocation.getArgument(0);
            return Optional.of(WorkflowDefinition.builder()
                .id(id)
                .name("demo")
                .description("desc")
                .version(1)
                .status(WorkflowStatus.DRAFT)
                .createdAt(Instant.parse("2026-01-01T00:00:00Z"))
                .updatedAt(Instant.parse("2026-01-01T00:00:00Z"))
                .build());
        });
        when(nodeRepository.findByWorkflowId(anyString())).thenReturn(List.of());
        when(edgeRepository.findByWorkflowId(anyString())).thenReturn(List.of());

        CreateWorkflowRequest request = new CreateWorkflowRequest(
            "demo",
            "desc",
            List.of(new WorkflowStepDto("step1", "Step 1", NodeType.BATCH_JOB, List.of()))
        );

        WorkflowResponse response = workflowService.create(request);

        assertThat(response.name()).isEqualTo("demo");
        assertThat(response.version()).isEqualTo(1);
        assertThat(response.status()).isEqualTo(WorkflowStatus.DRAFT);

        ArgumentCaptor<WorkflowDefinition> captor = ArgumentCaptor.forClass(WorkflowDefinition.class);
        verify(definitionRepository).save(captor.capture());
        assertThat(captor.getValue().getName()).isEqualTo("demo");
        verify(nodeRepository).saveAll(any());
    }

    @Test
    void listReturnsPaginatedResults() {
        when(definitionRepository.findAll()).thenReturn(List.of(
            WorkflowDefinition.builder()
                .id("wf-1")
                .name("one")
                .description("d1")
                .version(1)
                .status(WorkflowStatus.DRAFT)
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build(),
            WorkflowDefinition.builder()
                .id("wf-2")
                .name("two")
                .description("d2")
                .version(1)
                .status(WorkflowStatus.ACTIVE)
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build()
        ));
        when(nodeRepository.findByWorkflowId(anyString())).thenReturn(List.of());
        when(edgeRepository.findByWorkflowId(anyString())).thenReturn(List.of());

        PageResponse<WorkflowResponse> page = workflowService.list(null, 0, 1);

        assertThat(page.content()).hasSize(1);
        assertThat(page.totalElements()).isEqualTo(2);
    }

    @Test
    void getByIdThrowsWhenMissing() {
        when(definitionRepository.findById("missing")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> workflowService.getById("missing"))
            .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void archiveSetsStatusToArchived() {
        WorkflowDefinition existing = WorkflowDefinition.builder()
            .id("wf-1")
            .name("demo")
            .description("desc")
            .version(1)
            .status(WorkflowStatus.DRAFT)
            .createdAt(Instant.now())
            .updatedAt(Instant.now())
            .build();
        when(definitionRepository.findById("wf-1")).thenReturn(Optional.of(existing));
        when(definitionRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        workflowService.archive("wf-1");

        assertThat(existing.getStatus()).isEqualTo(WorkflowStatus.ARCHIVED);
        verify(definitionRepository).save(existing);
    }
}

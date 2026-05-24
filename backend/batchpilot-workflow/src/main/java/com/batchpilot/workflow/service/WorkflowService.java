package com.batchpilot.workflow.service;

import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.workflow.CreateWorkflowRequest;
import com.batchpilot.shared.dto.workflow.WorkflowResponse;
import com.batchpilot.shared.dto.workflow.WorkflowStepDto;
import com.batchpilot.shared.enums.WorkflowStatus;
import com.batchpilot.shared.exception.ResourceNotFoundException;
import com.batchpilot.workflow.domain.WorkflowDefinition;
import com.batchpilot.workflow.domain.WorkflowEdge;
import com.batchpilot.workflow.domain.WorkflowNode;
import com.batchpilot.workflow.repository.WorkflowDefinitionRepository;
import com.batchpilot.workflow.repository.WorkflowEdgeRepository;
import com.batchpilot.workflow.repository.WorkflowNodeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class WorkflowService {

    private final WorkflowDefinitionRepository definitionRepository;
    private final WorkflowNodeRepository nodeRepository;
    private final WorkflowEdgeRepository edgeRepository;

    @Transactional(readOnly = true)
    public PageResponse<WorkflowResponse> list(WorkflowStatus status, int page, int size) {
        PageRequest pageable = PageRequest.of(page, size);
        List<WorkflowDefinition> definitions = status == null
            ? definitionRepository.findAll()
            : definitionRepository.findByStatus(status);

        int from = Math.min(page * size, definitions.size());
        int to = Math.min(from + size, definitions.size());
        List<WorkflowResponse> content = definitions.subList(from, to).stream()
            .map(this::toResponse)
            .toList();

        return new PageResponse<>(content, page, size, definitions.size());
    }

    @Transactional(readOnly = true)
    public WorkflowResponse getById(String id) {
        WorkflowDefinition definition = definitionRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Workflow", id));
        return toResponse(definition);
    }

    @Transactional
    public WorkflowResponse create(CreateWorkflowRequest request) {
        Instant now = Instant.now();
        String workflowId = UUID.randomUUID().toString();

        WorkflowDefinition definition = WorkflowDefinition.builder()
            .id(workflowId)
            .name(request.name())
            .description(request.description())
            .version(1)
            .status(WorkflowStatus.DRAFT)
            .createdAt(now)
            .updatedAt(now)
            .build();
        definitionRepository.save(definition);

        saveNodesAndEdges(workflowId, request.steps());
        return getById(workflowId);
    }

    @Transactional
    public WorkflowResponse update(String id, CreateWorkflowRequest request) {
        WorkflowDefinition existing = definitionRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Workflow", id));

        nodeRepository.deleteByWorkflowId(id);
        edgeRepository.deleteByWorkflowId(id);

        existing.setName(request.name());
        existing.setDescription(request.description());
        existing.setVersion(existing.getVersion() + 1);
        existing.setUpdatedAt(Instant.now());
        definitionRepository.save(existing);

        saveNodesAndEdges(id, request.steps());
        return getById(id);
    }

    @Transactional
    public void archive(String id) {
        WorkflowDefinition existing = definitionRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Workflow", id));
        existing.setStatus(WorkflowStatus.ARCHIVED);
        existing.setUpdatedAt(Instant.now());
        definitionRepository.save(existing);
    }

    @Transactional(readOnly = true)
    public List<WorkflowNode> getNodes(String workflowId) {
        if (!definitionRepository.existsById(workflowId)) {
            throw new ResourceNotFoundException("Workflow", workflowId);
        }
        return nodeRepository.findByWorkflowId(workflowId);
    }

    @Transactional(readOnly = true)
    public List<WorkflowEdge> getEdges(String workflowId) {
        if (!definitionRepository.existsById(workflowId)) {
            throw new ResourceNotFoundException("Workflow", workflowId);
        }
        return edgeRepository.findByWorkflowId(workflowId);
    }

    private void saveNodesAndEdges(String workflowId, List<WorkflowStepDto> steps) {
        List<WorkflowNode> nodes = new ArrayList<>();
        List<WorkflowEdge> edges = new ArrayList<>();

        for (WorkflowStepDto step : steps) {
            nodes.add(WorkflowNode.builder()
                .id(UUID.randomUUID().toString())
                .workflowId(workflowId)
                .nodeKey(step.id())
                .name(step.name())
                .type(step.type())
                .configuration("{}")
                .build());

            if (step.dependsOn() != null) {
                for (String dependency : step.dependsOn()) {
                    edges.add(WorkflowEdge.builder()
                        .id(UUID.randomUUID().toString())
                        .workflowId(workflowId)
                        .sourceNodeKey(dependency)
                        .targetNodeKey(step.id())
                        .build());
                }
            }
        }

        nodeRepository.saveAll(nodes);
        edgeRepository.saveAll(edges);
    }

    private WorkflowResponse toResponse(WorkflowDefinition definition) {
        List<WorkflowNode> nodes = nodeRepository.findByWorkflowId(definition.getId());
        List<WorkflowEdge> edges = edgeRepository.findByWorkflowId(definition.getId());

        List<WorkflowStepDto> steps = nodes.stream()
            .map(node -> new WorkflowStepDto(
                node.getNodeKey(),
                node.getName(),
                node.getType(),
                edges.stream()
                    .filter(edge -> edge.getTargetNodeKey().equals(node.getNodeKey()))
                    .map(WorkflowEdge::getSourceNodeKey)
                    .toList()
            ))
            .toList();

        return new WorkflowResponse(
            definition.getId(),
            definition.getName(),
            definition.getDescription(),
            definition.getVersion(),
            definition.getStatus(),
            steps,
            definition.getCreatedAt(),
            definition.getUpdatedAt()
        );
    }
}

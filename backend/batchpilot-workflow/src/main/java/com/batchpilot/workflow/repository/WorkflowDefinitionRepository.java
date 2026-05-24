package com.batchpilot.workflow.repository;

import com.batchpilot.shared.enums.WorkflowStatus;
import com.batchpilot.workflow.domain.WorkflowDefinition;
import org.springframework.data.repository.ListCrudRepository;
import org.springframework.data.repository.ListPagingAndSortingRepository;

import java.util.List;

public interface WorkflowDefinitionRepository extends
    ListCrudRepository<WorkflowDefinition, String>,
    ListPagingAndSortingRepository<WorkflowDefinition, String> {

    List<WorkflowDefinition> findByStatus(WorkflowStatus status);
}

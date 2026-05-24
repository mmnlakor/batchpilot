package com.batchpilot.runtime.repository;

import com.batchpilot.runtime.domain.WorkflowRun;
import com.batchpilot.shared.enums.RunStatus;
import org.springframework.data.repository.ListCrudRepository;

import java.util.List;

public interface WorkflowRunRepository extends ListCrudRepository<WorkflowRun, String> {

    List<WorkflowRun> findByWorkflowId(String workflowId);

    List<WorkflowRun> findByStatus(RunStatus status);
}

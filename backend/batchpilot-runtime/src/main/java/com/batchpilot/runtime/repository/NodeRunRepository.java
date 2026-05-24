package com.batchpilot.runtime.repository;

import com.batchpilot.runtime.domain.NodeRun;
import org.springframework.data.repository.ListCrudRepository;

import java.util.List;

public interface NodeRunRepository extends ListCrudRepository<NodeRun, String> {

    List<NodeRun> findByWorkflowRunId(String workflowRunId);
}

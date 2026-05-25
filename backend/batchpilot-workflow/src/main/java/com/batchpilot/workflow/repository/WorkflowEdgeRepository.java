package com.batchpilot.workflow.repository;

import com.batchpilot.workflow.domain.WorkflowEdge;
import org.springframework.data.jdbc.repository.query.Modifying;
import org.springframework.data.jdbc.repository.query.Query;
import org.springframework.data.repository.ListCrudRepository;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface WorkflowEdgeRepository extends ListCrudRepository<WorkflowEdge, String> {

    List<WorkflowEdge> findByWorkflowId(String workflowId);

    @Modifying
    @Query("DELETE FROM \"workflow_edge\" WHERE \"workflow_id\" = :workflowId")
    void deleteByWorkflowId(@Param("workflowId") String workflowId);
}

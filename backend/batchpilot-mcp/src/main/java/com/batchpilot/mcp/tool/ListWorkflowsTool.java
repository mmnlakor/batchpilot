package com.batchpilot.mcp.tool;

import com.batchpilot.workflow.service.WorkflowService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class ListWorkflowsTool implements McpTool {

    private final WorkflowService workflowService;

    @Override
    public String getName() {
        return "list_workflows";
    }

    @Override
    public String getDescription() {
        return "List all workflow definitions";
    }

    @Override
    public Map<String, Object> getInputSchema() {
        return Map.of("type", "object", "properties", Map.of());
    }

    @Override
    public Object invoke(Map<String, Object> arguments) {
        return workflowService.list(null, 0, 100).content();
    }
}

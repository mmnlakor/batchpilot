package com.batchpilot.mcp.tool;

import com.batchpilot.runtime.service.RuntimeService;
import com.batchpilot.shared.dto.run.TriggerRunRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class TriggerJobTool implements McpTool {

    private final RuntimeService runtimeService;

    @Override
    public String getName() {
        return "trigger_job";
    }

    @Override
    public String getDescription() {
        return "Trigger a workflow run";
    }

    @Override
    public Map<String, Object> getInputSchema() {
        return Map.of(
            "type", "object",
            "required", List.of("workflowId"),
            "properties", Map.of("workflowId", Map.of("type", "string"))
        );
    }

    @Override
    public Object invoke(Map<String, Object> arguments) {
        String workflowId = (String) arguments.get("workflowId");
        return runtimeService.trigger(new TriggerRunRequest(workflowId, Map.of()));
    }
}

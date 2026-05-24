package com.batchpilot.mcp.tool;

import com.batchpilot.runtime.service.RuntimeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class GetRunStatusTool implements McpTool {

    private final RuntimeService runtimeService;

    @Override
    public String getName() {
        return "get_run_status";
    }

    @Override
    public String getDescription() {
        return "Get workflow run status by run ID";
    }

    @Override
    public Map<String, Object> getInputSchema() {
        return Map.of(
            "type", "object",
            "required", List.of("runId"),
            "properties", Map.of("runId", Map.of("type", "string"))
        );
    }

    @Override
    public Object invoke(Map<String, Object> arguments) {
        String runId = (String) arguments.get("runId");
        return runtimeService.getById(runId);
    }
}

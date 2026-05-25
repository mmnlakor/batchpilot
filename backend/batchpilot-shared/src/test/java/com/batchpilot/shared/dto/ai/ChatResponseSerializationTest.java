package com.batchpilot.shared.dto.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class ChatResponseSerializationTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void serializesToolCallsField() throws Exception {
        ChatResponse response = new ChatResponse(
            "chat-1",
            "llama3",
            new ChatMessageDto("assistant", "Hello"),
            List.of(new ChatToolCallDto("list_workflows", Map.of("status", "ACTIVE")))
        );

        JsonNode json = objectMapper.readTree(objectMapper.writeValueAsString(response));

        assertThat(json.has("toolCalls")).isTrue();
        assertThat(json.get("toolCalls")).isNotEmpty();
        assertThat(json.get("toolCalls").get(0).get("name").asText()).isEqualTo("list_workflows");
        assertThat(json.get("id").asText()).isEqualTo("chat-1");
        assertThat(json.get("model").asText()).isEqualTo("llama3");
    }
}

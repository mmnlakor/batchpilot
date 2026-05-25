package com.batchpilot.shared.dto.ai;

import java.util.List;

public record ChatResponse(
    String id,
    String model,
    ChatMessageDto message,
    List<ChatToolCallDto> toolCalls
) {
    public ChatResponse(String id, String model, ChatMessageDto message) {
        this(id, model, message, List.of());
    }
}

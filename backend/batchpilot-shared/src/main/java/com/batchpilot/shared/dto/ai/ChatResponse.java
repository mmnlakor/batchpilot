package com.batchpilot.shared.dto.ai;

public record ChatResponse(
    String id,
    String model,
    ChatMessageDto message
) {
}

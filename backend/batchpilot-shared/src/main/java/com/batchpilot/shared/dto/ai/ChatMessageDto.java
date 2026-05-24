package com.batchpilot.shared.dto.ai;

public record ChatMessageDto(
    String role,
    String content
) {
}

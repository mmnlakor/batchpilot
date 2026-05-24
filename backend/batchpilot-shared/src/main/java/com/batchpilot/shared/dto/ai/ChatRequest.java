package com.batchpilot.shared.dto.ai;

import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record ChatRequest(
    @NotEmpty List<ChatMessageDto> messages,
    String model,
    List<String> tools
) {
}

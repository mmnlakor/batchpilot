package com.batchpilot.shared.dto.ai;

import java.util.List;

public record ChatToolCallDto(
    String name,
    Object arguments
) {
}

package com.batchpilot.ai.service;

import com.batchpilot.ai.domain.ModelProviderConfig;
import com.batchpilot.ai.repository.ModelProviderConfigRepository;
import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.ai.ChatMessageDto;
import com.batchpilot.shared.dto.ai.ChatRequest;
import com.batchpilot.shared.dto.ai.ChatResponse;
import com.batchpilot.shared.dto.ai.ChatToolCallDto;
import com.batchpilot.shared.dto.ai.ModelProviderConfigRequest;
import com.batchpilot.shared.dto.ai.ModelProviderConfigResponse;
import com.batchpilot.shared.util.PageUtils;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AiService {

    private final ModelProviderConfigRepository configRepository;
    private final ObjectProvider<ChatClient.Builder> chatClientBuilder;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public PageResponse<ModelProviderConfigResponse> listConfigs(int page, int size) {
        List<ModelProviderConfigResponse> all = configRepository.findAll().stream().map(this::toResponse).toList();
        return PageUtils.paginate(all, page, size);
    }

    @Transactional
    public ModelProviderConfigResponse createConfig(ModelProviderConfigRequest request) {
        Instant now = Instant.now();
        ModelProviderConfig config = ModelProviderConfig.builder()
            .id(UUID.randomUUID().toString())
            .name(request.name())
            .providerType(request.providerType())
            .modelName(request.modelName())
            .baseUrl(request.baseUrl())
            .properties(toJson(request.properties()))
            .active(true)
            .createdAt(now)
            .updatedAt(now)
            .build();
        configRepository.save(config);
        return toResponse(config);
    }

    public ChatResponse chat(ChatRequest request) {
        String model = request.model() != null ? request.model() : "llama3";
        ChatMessageDto lastMessage = request.messages().getLast();

        ChatClient.Builder builder = chatClientBuilder.getIfAvailable();
        String content;
        if (builder != null) {
            try {
                content = builder.build()
                    .prompt()
                    .user(lastMessage.content())
                    .call()
                    .content();
            } catch (Exception ex) {
                content = "AI provider unavailable: " + ex.getMessage();
            }
        } else {
            content = "Echo: " + lastMessage.content();
        }

        List<ChatToolCallDto> toolCalls = request.tools() == null
            ? List.of()
            : request.tools().stream()
                .map(tool -> new ChatToolCallDto(tool, Map.of()))
                .toList();

        return new ChatResponse(
            UUID.randomUUID().toString(),
            model,
            new ChatMessageDto("assistant", content),
            toolCalls
        );
    }

    private ModelProviderConfigResponse toResponse(ModelProviderConfig config) {
        return new ModelProviderConfigResponse(
            config.getId(),
            config.getName(),
            config.getProviderType(),
            config.getModelName(),
            config.getBaseUrl(),
            fromJson(config.getProperties()),
            config.isActive(),
            config.getCreatedAt(),
            config.getUpdatedAt()
        );
    }

    private String toJson(Map<String, String> map) {
        if (map == null) {
            return "{}";
        }
        try {
            return objectMapper.writeValueAsString(map);
        } catch (JsonProcessingException ex) {
            throw new IllegalArgumentException("Invalid properties");
        }
    }

    private Map<String, String> fromJson(String json) {
        if (json == null || json.isBlank()) {
            return Map.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (JsonProcessingException ex) {
            return Map.of();
        }
    }
}

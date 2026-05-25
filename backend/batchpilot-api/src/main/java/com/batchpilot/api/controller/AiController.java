package com.batchpilot.api.controller;

import com.batchpilot.ai.service.AiService;
import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.ai.ChatRequest;
import com.batchpilot.shared.dto.ai.ChatResponse;
import com.batchpilot.shared.dto.ai.ModelProviderConfigRequest;
import com.batchpilot.shared.dto.ai.ModelProviderConfigResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/ai")
@RequiredArgsConstructor
@Tag(name = "AI")
public class AiController {

    private final AiService aiService;

    @PostMapping("/chat")
    public ChatResponse chat(@Valid @RequestBody ChatRequest request) {
        return aiService.chat(request);
    }

    @GetMapping("/providers")
    public PageResponse<ModelProviderConfigResponse> listProviders(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return aiService.listConfigs(page, size);
    }

    @PostMapping("/providers")
    public ResponseEntity<ModelProviderConfigResponse> createProvider(
        @Valid @RequestBody ModelProviderConfigRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(aiService.createConfig(request));
    }
}

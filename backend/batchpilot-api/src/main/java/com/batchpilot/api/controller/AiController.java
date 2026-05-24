package com.batchpilot.api.controller;

import com.batchpilot.ai.service.AiService;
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
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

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
    public List<ModelProviderConfigResponse> listProviders() {
        return aiService.listConfigs();
    }

    @PostMapping("/providers")
    public ResponseEntity<ModelProviderConfigResponse> createProvider(
        @Valid @RequestBody ModelProviderConfigRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(aiService.createConfig(request));
    }
}

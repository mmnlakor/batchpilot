package com.batchpilot.api.controller;

import com.batchpilot.batch.service.BatchJobService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/jobs")
@RequiredArgsConstructor
@Tag(name = "Jobs")
public class JobController {

    private final BatchJobService batchJobService;

    @GetMapping
    public List<Map<String, String>> list() {
        return batchJobService.listJobs();
    }
}

package com.batchpilot.api.controller;

import com.batchpilot.batch.service.BatchJobService;
import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.job.JobResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/jobs")
@RequiredArgsConstructor
@Tag(name = "Jobs")
public class JobController {

    private final BatchJobService batchJobService;

    @GetMapping
    public PageResponse<JobResponse> list(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return batchJobService.listJobs(page, size);
    }
}

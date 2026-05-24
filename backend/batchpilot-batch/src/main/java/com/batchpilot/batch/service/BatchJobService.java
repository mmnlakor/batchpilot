package com.batchpilot.batch.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class BatchJobService {

    private final BatchJobLauncher batchJobLauncher;

    public List<Map<String, String>> listJobs() {
        return List.of(Map.of(
            "name", batchJobLauncher.getSampleJobName(),
            "status", "REGISTERED"
        ));
    }
}

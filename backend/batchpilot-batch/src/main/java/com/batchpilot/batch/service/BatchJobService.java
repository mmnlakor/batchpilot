package com.batchpilot.batch.service;

import com.batchpilot.shared.dto.PageResponse;
import com.batchpilot.shared.dto.job.JobResponse;
import com.batchpilot.shared.util.PageUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BatchJobService {

    private final BatchJobLauncher batchJobLauncher;

    public PageResponse<JobResponse> listJobs(int page, int size) {
        List<JobResponse> jobs = List.of(new JobResponse(
            batchJobLauncher.getSampleJobName(),
            batchJobLauncher.getSampleJobName(),
            null,
            "sampleBatchStep",
            "REGISTERED"
        ));
        return PageUtils.paginate(jobs, page, size);
    }
}

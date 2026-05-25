package com.batchpilot.batch.service;

import com.batchpilot.batch.config.SampleBatchJobConfig;
import lombok.RequiredArgsConstructor;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.JobExecution;
import org.springframework.batch.core.JobParameters;
import org.springframework.batch.core.JobParametersBuilder;
import org.springframework.batch.core.launch.JobLauncher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BatchJobLauncher {

    private final JobLauncher jobLauncher;
    private final Job sampleBatchJob;

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public Long launchSampleJob(String runId, String nodeKey) throws Exception {
        JobParameters parameters = new JobParametersBuilder()
            .addString("runId", runId)
            .addString("nodeKey", nodeKey)
            .addLong("timestamp", System.currentTimeMillis())
            .toJobParameters();

        JobExecution execution = jobLauncher.run(sampleBatchJob, parameters);
        return execution.getId();
    }

    public String getSampleJobName() {
        return SampleBatchJobConfig.SAMPLE_JOB_NAME;
    }
}

package com.batchpilot.batch.config;

import org.springframework.batch.core.Job;
import org.springframework.batch.core.Step;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.repeat.RepeatStatus;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
public class SampleBatchJobConfig {

    public static final String SAMPLE_JOB_NAME = "sampleBatchJob";

    @Bean
    Job sampleBatchJob(JobRepository jobRepository, Step sampleBatchStep) {
        return new JobBuilder(SAMPLE_JOB_NAME, jobRepository)
            .start(sampleBatchStep)
            .build();
    }

    @Bean
    Step sampleBatchStep(JobRepository jobRepository, PlatformTransactionManager transactionManager) {
        return new StepBuilder("sampleBatchStep", jobRepository)
            .tasklet((contribution, chunkContext) -> {
                String runId = chunkContext.getStepContext()
                    .getStepExecution()
                    .getJobParameters()
                    .getString("runId", "unknown");
                String nodeKey = chunkContext.getStepContext()
                    .getStepExecution()
                    .getJobParameters()
                    .getString("nodeKey", "unknown");
                contribution.incrementWriteCount(1);
                return RepeatStatus.FINISHED;
            }, transactionManager)
            .build();
    }
}

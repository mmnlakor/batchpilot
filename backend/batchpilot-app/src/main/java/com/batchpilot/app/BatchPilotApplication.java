package com.batchpilot.app;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = "com.batchpilot")
public class BatchPilotApplication {

    public static void main(String[] args) {
        SpringApplication.run(BatchPilotApplication.class, args);
    }
}

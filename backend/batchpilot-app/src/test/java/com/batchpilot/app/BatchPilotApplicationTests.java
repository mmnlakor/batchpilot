package com.batchpilot.app;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(properties = {
    "spring.ai.model.chat=none"
})
@ActiveProfiles("test")
class BatchPilotApplicationTests {

    @Test
    void contextLoads() {
    }
}

package com.batchpilot.core.config;

import com.batchpilot.core.domain.NewJdbcAggregate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.jdbc.repository.config.EnableJdbcRepositories;
import org.springframework.data.relational.core.mapping.event.AfterConvertCallback;
import org.springframework.data.relational.core.mapping.event.AfterSaveCallback;

@Configuration
@EnableJdbcRepositories(basePackages = "com.batchpilot")
public class JdbcConfig {

    @Bean
    AfterConvertCallback<NewJdbcAggregate<?>> markLoadedCallback() {
        return aggregate -> {
            aggregate.markNotNew();
            return aggregate;
        };
    }

    @Bean
    AfterSaveCallback<NewJdbcAggregate<?>> markSavedCallback() {
        return aggregate -> {
            aggregate.markNotNew();
            return aggregate;
        };
    }
}

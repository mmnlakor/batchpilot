package com.batchpilot.ai.domain;

import com.batchpilot.core.domain.NewJdbcAggregate;
import com.batchpilot.shared.enums.ModelProviderType;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Version;
import org.springframework.data.relational.core.mapping.Table;

import java.time.Instant;

@Data
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@Table("model_provider_config")
public class ModelProviderConfig extends NewJdbcAggregate<String> {

    @Id
    private String id;
    private String name;
    private ModelProviderType providerType;
    private String modelName;
    private String baseUrl;
    private String properties;
    private boolean active;
    private Instant createdAt;
    private Instant updatedAt;
    @Version
    private Long lockVersion;
}

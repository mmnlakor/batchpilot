package com.batchpilot.datasource.domain;

import com.batchpilot.core.domain.NewJdbcAggregate;
import com.batchpilot.shared.enums.DatasourceStatus;
import com.batchpilot.shared.enums.DatasourceType;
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
@Table("datasource_connection")
public class DataSourceConnection extends NewJdbcAggregate<String> {

    @Id
    private String id;
    private String name;
    private DatasourceType type;
    private DatasourceStatus status;
    private String connectionProperties;
    private Instant createdAt;
    private Instant updatedAt;
    @Version
    private Long lockVersion;
}

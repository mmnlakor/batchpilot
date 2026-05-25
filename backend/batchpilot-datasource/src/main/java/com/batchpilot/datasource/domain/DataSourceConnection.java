package com.batchpilot.datasource.domain;

import com.batchpilot.shared.enums.DatasourceStatus;
import com.batchpilot.shared.enums.DatasourceType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Version;
import org.springframework.data.relational.core.mapping.Table;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table("datasource_connection")
public class DataSourceConnection {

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

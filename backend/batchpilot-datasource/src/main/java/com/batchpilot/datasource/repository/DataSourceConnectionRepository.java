package com.batchpilot.datasource.repository;

import com.batchpilot.datasource.domain.DataSourceConnection;
import org.springframework.data.repository.ListCrudRepository;

public interface DataSourceConnectionRepository extends ListCrudRepository<DataSourceConnection, String> {
}

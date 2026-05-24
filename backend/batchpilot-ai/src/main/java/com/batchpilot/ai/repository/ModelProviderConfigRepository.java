package com.batchpilot.ai.repository;

import com.batchpilot.ai.domain.ModelProviderConfig;
import org.springframework.data.repository.ListCrudRepository;

import java.util.List;

public interface ModelProviderConfigRepository extends ListCrudRepository<ModelProviderConfig, String> {

    List<ModelProviderConfig> findByActiveTrue();
}

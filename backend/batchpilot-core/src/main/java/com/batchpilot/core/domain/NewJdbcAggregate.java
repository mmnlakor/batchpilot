package com.batchpilot.core.domain;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;
import org.springframework.data.annotation.Transient;
import org.springframework.data.domain.Persistable;

/**
 * Base for Spring Data JDBC aggregates with application-assigned ids.
 * Without {@link Persistable}, a non-null {@code @Id} is treated as an update, not an insert.
 */
@Getter
@SuperBuilder
@NoArgsConstructor
public abstract class NewJdbcAggregate<ID> implements Persistable<ID> {

    @Transient
    @lombok.Builder.Default
    private boolean newEntity = true;

    public abstract ID getId();

    @Override
    public boolean isNew() {
        return newEntity;
    }

    public void markNotNew() {
        this.newEntity = false;
    }
}

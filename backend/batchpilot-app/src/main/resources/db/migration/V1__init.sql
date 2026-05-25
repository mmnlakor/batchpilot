-- BatchPilot domain schema

CREATE TABLE workflow_definition (
    id           VARCHAR(36)  PRIMARY KEY,
    name         VARCHAR(255) NOT NULL,
    description  TEXT,
    version      INT          NOT NULL DEFAULT 1,
    status       VARCHAR(32)  NOT NULL,
    created_at   TIMESTAMP    NOT NULL,
    updated_at   TIMESTAMP    NOT NULL,
    lock_version BIGINT       NOT NULL DEFAULT 0
);

CREATE TABLE workflow_node (
    id            VARCHAR(36)  PRIMARY KEY,
    workflow_id   VARCHAR(36)  NOT NULL,
    node_key      VARCHAR(128) NOT NULL,
    name          VARCHAR(255) NOT NULL,
    type          VARCHAR(32)  NOT NULL,
    configuration TEXT,
    CONSTRAINT fk_workflow_node_definition FOREIGN KEY (workflow_id) REFERENCES workflow_definition (id)
);

CREATE TABLE workflow_edge (
    id               VARCHAR(36)  PRIMARY KEY,
    workflow_id      VARCHAR(36)  NOT NULL,
    source_node_key  VARCHAR(128) NOT NULL,
    target_node_key  VARCHAR(128) NOT NULL,
    CONSTRAINT fk_workflow_edge_definition FOREIGN KEY (workflow_id) REFERENCES workflow_definition (id)
);

CREATE TABLE workflow_run (
    id           VARCHAR(36) PRIMARY KEY,
    workflow_id  VARCHAR(36) NOT NULL,
    status       VARCHAR(32) NOT NULL,
    parameters   TEXT,
    started_at   TIMESTAMP,
    completed_at TIMESTAMP,
    CONSTRAINT fk_workflow_run_definition FOREIGN KEY (workflow_id) REFERENCES workflow_definition (id)
);

CREATE TABLE node_run (
    id                     VARCHAR(36) PRIMARY KEY,
    workflow_run_id        VARCHAR(36) NOT NULL,
    node_key               VARCHAR(128) NOT NULL,
    status                 VARCHAR(32) NOT NULL,
    batch_job_execution_id BIGINT,
    error_message          TEXT,
    started_at             TIMESTAMP,
    completed_at           TIMESTAMP,
    CONSTRAINT fk_node_run_workflow_run FOREIGN KEY (workflow_run_id) REFERENCES workflow_run (id)
);

CREATE TABLE datasource_connection (
    id                    VARCHAR(36) PRIMARY KEY,
    name                  VARCHAR(255) NOT NULL,
    type                  VARCHAR(32)  NOT NULL,
    status                VARCHAR(32)  NOT NULL,
    connection_properties TEXT         NOT NULL,
    created_at            TIMESTAMP    NOT NULL,
    updated_at            TIMESTAMP    NOT NULL,
    lock_version          BIGINT       NOT NULL DEFAULT 0
);

CREATE TABLE model_provider_config (
    id            VARCHAR(36) PRIMARY KEY,
    name          VARCHAR(255) NOT NULL,
    provider_type VARCHAR(32)  NOT NULL,
    model_name    VARCHAR(128) NOT NULL,
    base_url      VARCHAR(512),
    properties    TEXT,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP    NOT NULL,
    updated_at    TIMESTAMP    NOT NULL,
    lock_version  BIGINT       NOT NULL DEFAULT 0
);

CREATE TABLE mcp_tool_audit_log (
    id            VARCHAR(36) PRIMARY KEY,
    tool_name     VARCHAR(128) NOT NULL,
    arguments     TEXT,
    result        TEXT,
    error_message TEXT,
    invoked_at    TIMESTAMP    NOT NULL
);

CREATE INDEX idx_workflow_node_workflow_id ON workflow_node (workflow_id);
CREATE INDEX idx_workflow_edge_workflow_id ON workflow_edge (workflow_id);
CREATE INDEX idx_workflow_run_workflow_id ON workflow_run (workflow_id);
CREATE INDEX idx_node_run_workflow_run_id ON node_run (workflow_run_id);

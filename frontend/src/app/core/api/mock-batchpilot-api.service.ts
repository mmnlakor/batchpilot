import { Injectable } from '@angular/core';
import { delay, map, Observable, of } from 'rxjs';

import { BatchPilotApi } from './batchpilot-api';
import {
  ChatRequest,
  ChatResponse,
  CreateDatasourceRequest,
  CreateModelProviderConfigRequest,
  CreateWorkflowRequest,
  Datasource,
  DatasourceTestResult,
  HealthResponse,
  InvokeMcpToolRequest,
  InvokeMcpToolResponse,
  Job,
  McpAuditLog,
  McpToolsResponse,
  ModelProviderConfig,
  PageRequest,
  PageResponse,
  Run,
  RunFilters,
  TriggerRunRequest,
  UpdateDatasourceRequest,
  UpdateWorkflowRequest,
  Workflow,
  WorkflowFilters,
  WorkflowStatus
} from '../models/api.models';

const now = '2026-05-25T10:00:00Z';

@Injectable()
export class MockBatchPilotApi extends BatchPilotApi {
  private workflows: Workflow[] = [
    {
      id: 'wf-nightly-ledger',
      name: 'Nightly Ledger Reconciliation',
      description: 'Pulls raw ledger files, validates balances, and publishes exception reports.',
      version: 4,
      status: 'ACTIVE',
      steps: [
        { id: 'extract-ledger', name: 'Extract ledger rows', type: 'BATCH_JOB', dependsOn: [] },
        { id: 'normalize', name: 'Normalize fields', type: 'TRANSFORM', dependsOn: ['extract-ledger'] },
        { id: 'variance-check', name: 'Variance check', type: 'CONDITION', dependsOn: ['normalize'] }
      ],
      createdAt: '2026-01-04T09:00:00Z',
      updatedAt: now
    },
    {
      id: 'wf-customer-import',
      name: 'Customer Import',
      description: 'Imports customer updates from S3 and syncs them into operational stores.',
      version: 2,
      status: 'DRAFT',
      steps: [
        { id: 'fetch-file', name: 'Fetch file', type: 'BATCH_JOB', dependsOn: [] },
        { id: 'dedupe', name: 'Dedupe customers', type: 'TRANSFORM', dependsOn: ['fetch-file'] }
      ],
      createdAt: '2026-02-16T11:45:00Z',
      updatedAt: '2026-05-22T12:05:00Z'
    }
  ];

  private jobs: Job[] = [
    { id: 'sampleBatchJob', name: 'sampleBatchJob', workflowId: null, stepName: 'sampleBatchStep', status: 'REGISTERED' },
    {
      id: 'ledgerExtractJob',
      name: 'ledgerExtractJob',
      workflowId: 'wf-nightly-ledger',
      stepName: 'extract-ledger',
      status: 'REGISTERED'
    }
  ];

  private datasources: Datasource[] = [
    {
      id: 'ds-main-postgres',
      name: 'Core Postgres',
      type: 'POSTGRESQL',
      status: 'ACTIVE',
      connectionProperties: {
        url: 'jdbc:postgresql://localhost/batchpilot',
        username: 'batchpilot',
        password: '****'
      },
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: now
    },
    {
      id: 'ds-import-bucket',
      name: 'Imports S3 Bucket',
      type: 'S3',
      status: 'ACTIVE',
      connectionProperties: {
        bucket: 'batchpilot-imports',
        token: '****'
      },
      createdAt: '2026-02-10T10:20:00Z',
      updatedAt: '2026-05-20T08:30:00Z'
    },
    {
      id: 'ds-file-drop',
      name: 'File Drop',
      type: 'FILE',
      status: 'INACTIVE',
      connectionProperties: {
        path: '/data/imports'
      },
      createdAt: '2026-03-12T14:25:00Z',
      updatedAt: '2026-05-18T14:25:00Z'
    }
  ];

  private runs: Run[] = [
    {
      id: 'run-1042',
      workflowId: 'wf-nightly-ledger',
      status: 'COMPLETED',
      startedAt: '2026-05-25T01:00:00Z',
      completedAt: '2026-05-25T01:17:31Z',
      steps: [
        {
          stepId: 'extract-ledger',
          status: 'COMPLETED',
          batchJobExecutionId: 10421,
          errorMessage: null,
          startedAt: '2026-05-25T01:00:02Z',
          completedAt: '2026-05-25T01:05:10Z'
        },
        {
          stepId: 'normalize',
          status: 'COMPLETED',
          batchJobExecutionId: 10422,
          errorMessage: null,
          startedAt: '2026-05-25T01:05:11Z',
          completedAt: '2026-05-25T01:12:40Z'
        },
        {
          stepId: 'variance-check',
          status: 'COMPLETED',
          batchJobExecutionId: 10423,
          errorMessage: null,
          startedAt: '2026-05-25T01:12:41Z',
          completedAt: '2026-05-25T01:17:31Z'
        }
      ]
    },
    {
      id: 'run-1041',
      workflowId: 'wf-nightly-ledger',
      status: 'FAILED',
      startedAt: '2026-05-25T00:15:00Z',
      completedAt: '2026-05-25T00:21:04Z',
      steps: [
        {
          stepId: 'extract-ledger',
          status: 'COMPLETED',
          batchJobExecutionId: 10411,
          errorMessage: null,
          startedAt: '2026-05-25T00:15:01Z',
          completedAt: '2026-05-25T00:17:22Z'
        },
        {
          stepId: 'normalize',
          status: 'FAILED',
          batchJobExecutionId: 10412,
          errorMessage: 'Source row failed validation',
          startedAt: '2026-05-25T00:17:23Z',
          completedAt: '2026-05-25T00:21:04Z'
        },
        {
          stepId: 'variance-check',
          status: 'PENDING',
          batchJobExecutionId: null,
          errorMessage: null
        }
      ]
    },
    {
      id: 'run-1040',
      workflowId: 'wf-customer-import',
      status: 'RUNNING',
      startedAt: '2026-05-25T09:52:10Z',
      steps: [
        {
          stepId: 'fetch-file',
          status: 'COMPLETED',
          batchJobExecutionId: 10401,
          errorMessage: null,
          startedAt: '2026-05-25T09:52:11Z',
          completedAt: '2026-05-25T09:55:00Z'
        },
        {
          stepId: 'dedupe',
          status: 'RUNNING',
          batchJobExecutionId: 10402,
          errorMessage: null,
          startedAt: '2026-05-25T09:55:01Z'
        }
      ]
    }
  ];

  private modelProviders: ModelProviderConfig[] = [
    {
      id: 'provider-ollama',
      name: 'Local Ollama',
      providerType: 'OLLAMA',
      modelName: 'llama3',
      baseUrl: 'http://localhost:11434',
      properties: {},
      active: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: now
    },
    {
      id: 'provider-mistral',
      name: 'Mistral Cloud',
      providerType: 'MISTRAL',
      modelName: 'mistral-large-latest',
      baseUrl: 'https://api.mistral.ai',
      properties: { apiKey: '****' },
      active: false,
      createdAt: '2026-03-15T09:30:00Z',
      updatedAt: '2026-05-22T16:00:00Z'
    }
  ];

  private mcpAuditLogs: McpAuditLog[] = [
    {
      id: 'audit-1',
      toolName: 'list_workflows',
      requester: 'ai-assistant',
      arguments: '{}',
      result: '{"count":2}',
      errorMessage: null,
      invokedAt: '2026-05-25T09:55:00Z'
    },
    {
      id: 'audit-2',
      toolName: 'get_run_status',
      requester: 'ai-assistant',
      arguments: '{"runId":"run-1041"}',
      result: '{}',
      errorMessage: 'Run step failed validation',
      invokedAt: '2026-05-25T00:21:04Z'
    }
  ];

  listWorkflows(filters: WorkflowFilters = {}): Observable<PageResponse<Workflow>> {
    const content = this.workflows.filter((workflow) => filters.status === undefined || workflow.status === filters.status);
    return this.respond(this.page(content, filters.page, filters.size));
  }

  createWorkflow(request: CreateWorkflowRequest): Observable<Workflow> {
    const workflow: Workflow = {
      ...request,
      id: `wf-${crypto.randomUUID()}`,
      version: 1,
      status: 'DRAFT',
      createdAt: now,
      updatedAt: now
    };
    this.workflows = [workflow, ...this.workflows];
    return this.respond(workflow);
  }

  getWorkflow(id: string): Observable<Workflow> {
    return this.respond(this.findWorkflow(id));
  }

  updateWorkflow(id: string, request: UpdateWorkflowRequest): Observable<Workflow> {
    const existing = this.findWorkflow(id);
    const updated: Workflow = {
      ...existing,
      ...request,
      version: existing.version + 1,
      updatedAt: now
    };
    this.workflows = this.workflows.map((workflow) => (workflow.id === id ? updated : workflow));
    return this.respond(updated);
  }

  archiveWorkflow(id: string): Observable<void> {
    this.workflows = this.workflows.map((workflow) =>
      workflow.id === id ? { ...workflow, status: 'ARCHIVED' satisfies WorkflowStatus, updatedAt: now } : workflow
    );
    return this.respond(undefined);
  }

  listJobs(pageRequest: PageRequest = {}): Observable<PageResponse<Job>> {
    return this.respond(this.page(this.jobs, pageRequest.page, pageRequest.size));
  }

  listRuns(filters: RunFilters = {}): Observable<PageResponse<Run>> {
    const content = this.runs.filter((run) => {
      const matchesWorkflow = filters.workflowId === undefined || run.workflowId === filters.workflowId;
      const matchesStatus = filters.status === undefined || run.status === filters.status;
      return matchesWorkflow && matchesStatus;
    });
    return this.respond(this.page(content, filters.page, filters.size));
  }

  triggerRun(request: TriggerRunRequest): Observable<Run> {
    const workflow = this.findWorkflow(request.workflowId);
    const run: Run = {
      id: `run-${crypto.randomUUID()}`,
      workflowId: request.workflowId,
      status: 'RUNNING',
      startedAt: now,
      steps: workflow.steps.map((step, index) => ({
        stepId: step.id,
        status: index === 0 ? 'RUNNING' : 'PENDING',
        batchJobExecutionId: index === 0 ? Date.now() : null,
        errorMessage: null
      }))
    };
    this.runs = [run, ...this.runs];
    return this.respond(run);
  }

  getRun(id: string): Observable<Run> {
    return this.respond(this.runs.find((run) => run.id === id) ?? this.runs[0]);
  }

  cancelRun(id: string): Observable<Run> {
    const existing = this.runs.find((run) => run.id === id) ?? this.runs[0];
    const cancelled: Run = { ...existing, status: 'CANCELLED', completedAt: now };
    this.runs = this.runs.map((run) => (run.id === id ? cancelled : run));
    return this.respond(cancelled);
  }

  listDatasources(pageRequest: PageRequest = {}): Observable<PageResponse<Datasource>> {
    return this.respond(this.page(this.datasources, pageRequest.page, pageRequest.size));
  }

  getDatasource(id: string): Observable<Datasource> {
    return this.respond(this.findDatasource(id));
  }

  createDatasource(request: CreateDatasourceRequest): Observable<Datasource> {
    const datasource: Datasource = {
      id: `ds-${crypto.randomUUID()}`,
      name: request.name,
      type: request.type,
      status: 'ACTIVE',
      connectionProperties: this.maskSecrets(request.connectionProperties),
      createdAt: now,
      updatedAt: now
    };
    this.datasources = [datasource, ...this.datasources];
    return this.respond(datasource);
  }

  updateDatasource(id: string, request: UpdateDatasourceRequest): Observable<Datasource> {
    const existing = this.findDatasource(id);
    const updated: Datasource = {
      ...existing,
      name: request.name,
      type: request.type,
      connectionProperties: this.maskSecrets(request.connectionProperties),
      updatedAt: now
    };
    this.datasources = this.datasources.map((datasource) => (datasource.id === id ? updated : datasource));
    return this.respond(updated);
  }

  deactivateDatasource(id: string): Observable<void> {
    this.datasources = this.datasources.map((datasource) =>
      datasource.id === id ? { ...datasource, status: 'INACTIVE', updatedAt: now } : datasource
    );
    return this.respond(undefined);
  }

  testDatasource(id: string): Observable<DatasourceTestResult> {
    const datasource = this.datasources.find((item) => item.id === id);
    return this.respond({
      success: datasource?.status === 'ACTIVE',
      message: datasource?.status === 'ACTIVE' ? 'Connection successful' : 'Datasource is inactive',
      latencyMs: datasource?.status === 'ACTIVE' ? 42 : 0
    });
  }

  sendChat(request: ChatRequest): Observable<ChatResponse> {
    const latestMessage = request.messages.at(-1)?.content ?? 'the current workspace';
    return this.respond({
      id: `chat-${crypto.randomUUID()}`,
      model: request.model,
      message: {
        role: 'assistant',
        content: `I checked ${latestMessage}. The latest failed run is run-1041 in the normalize step.`
      },
      toolCalls: request.tools.map((tool) => ({ name: tool, arguments: {} }))
    });
  }

  listModelProviders(pageRequest: PageRequest = {}): Observable<PageResponse<ModelProviderConfig>> {
    return this.respond(this.page(this.modelProviders, pageRequest.page, pageRequest.size));
  }

  createModelProvider(request: CreateModelProviderConfigRequest): Observable<ModelProviderConfig> {
    const provider: ModelProviderConfig = {
      ...request,
      id: `provider-${crypto.randomUUID()}`,
      properties: this.maskProviderProperties(request.properties),
      active: true,
      createdAt: now,
      updatedAt: now
    };
    this.modelProviders = [provider, ...this.modelProviders];
    return this.respond(provider);
  }

  listMcpTools(): Observable<McpToolsResponse> {
    return this.respond({
      tools: [
        { name: 'list_workflows', description: 'List all workflow definitions', inputSchema: {} },
        { name: 'get_run_status', description: 'Get run status and step details', inputSchema: { runId: 'string' } },
        { name: 'test_datasource', description: 'Test datasource connectivity', inputSchema: { datasourceId: 'string' } }
      ]
    });
  }

  invokeMcpTool(name: string, request: InvokeMcpToolRequest): Observable<InvokeMcpToolResponse> {
    return this.respond({
      result: { tool: name, arguments: request.arguments, mode: 'mock' },
      error: null
    });
  }

  listMcpAuditLogs(pageRequest: PageRequest = {}): Observable<PageResponse<McpAuditLog>> {
    return this.respond(this.page(this.mcpAuditLogs, pageRequest.page, pageRequest.size));
  }

  getHealth(): Observable<HealthResponse> {
    return this.respond({ status: 'UP', components: { api: { status: 'MOCK' } } });
  }

  getOpenApiSpec(): Observable<Record<string, unknown>> {
    return this.respond({ openapi: '3.0.1', info: { title: 'BatchPilot API', version: 'mock' } });
  }

  private findWorkflow(id: string): Workflow {
    return this.workflows.find((workflow) => workflow.id === id) ?? this.workflows[0];
  }

  private findDatasource(id: string): Datasource {
    return this.datasources.find((datasource) => datasource.id === id) ?? this.datasources[0];
  }

  private page<T>(content: readonly T[], page = 0, size = 20): PageResponse<T> {
    const start = page * size;
    return {
      content: content.slice(start, start + size),
      page,
      size,
      totalElements: content.length
    };
  }

  private maskSecrets(properties: Datasource['connectionProperties']): Datasource['connectionProperties'] {
    return Object.fromEntries(
      Object.entries(properties).map(([key, value]) => [key, this.isSecretKey(key) ? '****' : value])
    );
  }

  private maskProviderProperties(properties: Record<string, unknown>): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(properties).map(([key, value]) => [key, this.isSecretKey(key) ? '****' : value])
    );
  }

  private isSecretKey(key: string): boolean {
    return ['password', 'secret', 'apikey', 'api_key', 'token'].includes(key.toLowerCase());
  }

  private respond<T>(value: T): Observable<T> {
    return of(value).pipe(
      delay(180),
      map((payload) => structuredClone(payload))
    );
  }
}

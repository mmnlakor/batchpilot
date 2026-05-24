import { Injectable } from '@angular/core';
import { delay, map, Observable, of } from 'rxjs';

import { BatchPilotApi } from './batchpilot-api';
import {
  ChatRequest,
  ChatResponse,
  CreateDatasourceRequest,
  CreateWorkflowRequest,
  Datasource,
  DatasourceTestResult,
  HealthResponse,
  InvokeMcpToolRequest,
  InvokeMcpToolResponse,
  Job,
  McpToolsResponse,
  PageResponse,
  RegisterJobRequest,
  Run,
  RunFilters,
  RunSummary,
  TriggerRunRequest,
  UpdateWorkflowRequest,
  Workflow,
  WorkflowStatus,
  WorkflowSummary
} from '../models/api.models';

const now = '2026-05-24T18:30:00Z';

@Injectable()
export class MockBatchPilotApi extends BatchPilotApi {
  private workflows: Workflow[] = [
    {
      id: 'wf-nightly-ledger',
      name: 'Nightly Ledger Reconciliation',
      description: 'Pulls raw ledger files, validates balances, and publishes exception reports.',
      version: 4,
      status: 'ACTIVE',
      createdAt: '2026-01-04T09:00:00Z',
      updatedAt: now,
      steps: [
        { id: 'extract-ledger', name: 'Extract ledger rows', type: 'BATCH_JOB', dependsOn: [] },
        { id: 'normalize', name: 'Normalize fields', type: 'TRANSFORM', dependsOn: ['extract-ledger'] },
        { id: 'variance-check', name: 'Variance check', type: 'CONDITION', dependsOn: ['normalize'] }
      ]
    },
    {
      id: 'wf-customer-import',
      name: 'Customer Import',
      description: 'Imports customer updates from S3 and syncs them into operational stores.',
      version: 2,
      status: 'DRAFT',
      createdAt: '2026-02-16T11:45:00Z',
      updatedAt: '2026-05-22T12:05:00Z',
      steps: [
        { id: 'fetch-csv', name: 'Fetch CSV', type: 'BATCH_JOB', dependsOn: [] },
        { id: 'dedupe', name: 'Dedupe customers', type: 'TRANSFORM', dependsOn: ['fetch-csv'] }
      ]
    },
    {
      id: 'wf-risk-score',
      name: 'Risk Score Refresh',
      description: 'Refreshes model-ready risk features and records an audit checkpoint.',
      version: 7,
      status: 'ACTIVE',
      createdAt: '2026-03-02T07:15:00Z',
      updatedAt: '2026-05-24T06:15:00Z',
      steps: [
        { id: 'load-features', name: 'Load feature snapshot', type: 'BATCH_JOB', dependsOn: [] },
        { id: 'score', name: 'Score accounts', type: 'TRANSFORM', dependsOn: ['load-features'] },
        { id: 'publish', name: 'Publish risk bands', type: 'BATCH_JOB', dependsOn: ['score'] }
      ]
    }
  ];

  private datasources: Datasource[] = [
    { id: 'ds-main-postgres', name: 'Core Postgres', type: 'POSTGRESQL', status: 'ACTIVE', createdAt: '2026-01-01T00:00:00Z' },
    { id: 'ds-import-bucket', name: 'Imports S3 Bucket', type: 'S3', status: 'ACTIVE', createdAt: '2026-02-10T10:20:00Z' },
    { id: 'ds-local-h2', name: 'Local H2 Sandbox', type: 'H2', status: 'INACTIVE', createdAt: '2026-03-12T14:25:00Z' }
  ];

  private runs: Run[] = [
    {
      id: 'run-1042',
      workflowId: 'wf-nightly-ledger',
      status: 'COMPLETED',
      startedAt: '2026-05-24T01:00:00Z',
      completedAt: '2026-05-24T01:17:31Z',
      steps: [
        { stepId: 'extract-ledger', status: 'COMPLETED', batchJobExecutionId: 10421 },
        { stepId: 'normalize', status: 'COMPLETED', batchJobExecutionId: 10422 },
        { stepId: 'variance-check', status: 'COMPLETED', batchJobExecutionId: 10423 }
      ]
    },
    {
      id: 'run-1041',
      workflowId: 'wf-risk-score',
      status: 'FAILED',
      startedAt: '2026-05-24T00:15:00Z',
      completedAt: '2026-05-24T00:21:04Z',
      steps: [
        { stepId: 'load-features', status: 'COMPLETED', batchJobExecutionId: 10411 },
        { stepId: 'score', status: 'FAILED', batchJobExecutionId: 10412 },
        { stepId: 'publish', status: 'SKIPPED' }
      ]
    },
    {
      id: 'run-1040',
      workflowId: 'wf-customer-import',
      status: 'RUNNING',
      startedAt: '2026-05-24T18:24:10Z',
      steps: [
        { stepId: 'fetch-csv', status: 'COMPLETED', batchJobExecutionId: 10401 },
        { stepId: 'dedupe', status: 'RUNNING', batchJobExecutionId: 10402 }
      ]
    }
  ];

  listWorkflows(): Observable<PageResponse<WorkflowSummary>> {
    return this.respond({
      content: this.workflows.map(({ steps: _steps, ...workflow }) => workflow),
      page: 0,
      size: 20,
      totalElements: this.workflows.length
    });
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

  listJobs(): Observable<PageResponse<Job>> {
    return this.respond({
      content: [
        { id: 'job-ledger-extract', name: 'ledgerExtractJob', workflowId: 'wf-nightly-ledger', stepName: 'Extract ledger rows', status: 'REGISTERED' },
        { id: 'job-risk-publish', name: 'riskPublishJob', workflowId: 'wf-risk-score', stepName: 'Publish risk bands', status: 'REGISTERED' }
      ]
    });
  }

  registerJob(request: RegisterJobRequest): Observable<Job> {
    return this.respond({
      id: `job-${crypto.randomUUID()}`,
      name: request.name,
      workflowId: request.workflowId,
      stepName: request.stepName,
      status: 'REGISTERED'
    });
  }

  listRuns(filters: RunFilters = {}): Observable<PageResponse<Run>> {
    const content = this.runs.filter((run) => {
      const matchesWorkflow = filters.workflowId === undefined || run.workflowId === filters.workflowId;
      const matchesStatus = filters.status === undefined || run.status === filters.status;
      return matchesWorkflow && matchesStatus;
    });
    return this.respond({ content, page: filters.page ?? 0, size: filters.size ?? 20, totalElements: content.length });
  }

  triggerRun(request: TriggerRunRequest): Observable<RunSummary> {
    const run: Run = {
      id: `run-${crypto.randomUUID()}`,
      workflowId: request.workflowId,
      status: 'PENDING',
      startedAt: now,
      steps: []
    };
    this.runs = [run, ...this.runs];
    return this.respond({ id: run.id, workflowId: run.workflowId, status: run.status });
  }

  getRun(id: string): Observable<Run> {
    return this.respond(this.runs.find((run) => run.id === id) ?? this.runs[0]);
  }

  cancelRun(id: string): Observable<Run> {
    const cancelled = { ...this.runs.find((run) => run.id === id), status: 'CANCELLED' as const, completedAt: now } as Run;
    this.runs = this.runs.map((run) => (run.id === id ? cancelled : run));
    return this.respond(cancelled);
  }

  listDatasources(): Observable<PageResponse<Datasource>> {
    return this.respond({ content: this.datasources });
  }

  createDatasource(request: CreateDatasourceRequest): Observable<Datasource> {
    const datasource: Datasource = {
      id: `ds-${crypto.randomUUID()}`,
      name: request.name,
      type: request.type,
      status: 'ACTIVE',
      createdAt: now
    };
    this.datasources = [datasource, ...this.datasources];
    return this.respond(datasource);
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
        content: `I checked ${latestMessage}. The latest failed run is run-1041 in the scoring step.`
      },
      toolCalls: request.tools.map((tool) => ({ name: tool, status: 'mocked' }))
    });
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

  getHealth(): Observable<HealthResponse> {
    return this.respond({ status: 'UP', components: { api: { status: 'MOCK' } } });
  }

  getOpenApiSpec(): Observable<Record<string, unknown>> {
    return this.respond({ openapi: '3.0.1', info: { title: 'BatchPilot API', version: 'mock' } });
  }

  private findWorkflow(id: string): Workflow {
    return this.workflows.find((workflow) => workflow.id === id) ?? this.workflows[0];
  }

  private respond<T>(value: T): Observable<T> {
    return of(value).pipe(
      delay(180),
      map((payload) => structuredClone(payload))
    );
  }
}

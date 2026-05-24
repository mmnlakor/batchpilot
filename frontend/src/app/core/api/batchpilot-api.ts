import { Observable } from 'rxjs';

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
  WorkflowSummary
} from '../models/api.models';

export abstract class BatchPilotApi {
  abstract listWorkflows(): Observable<PageResponse<WorkflowSummary>>;
  abstract createWorkflow(request: CreateWorkflowRequest): Observable<Workflow>;
  abstract getWorkflow(id: string): Observable<Workflow>;
  abstract updateWorkflow(id: string, request: UpdateWorkflowRequest): Observable<Workflow>;
  abstract archiveWorkflow(id: string): Observable<void>;

  abstract listJobs(): Observable<PageResponse<Job>>;
  abstract registerJob(request: RegisterJobRequest): Observable<Job>;

  abstract listRuns(filters?: RunFilters): Observable<PageResponse<Run>>;
  abstract triggerRun(request: TriggerRunRequest): Observable<RunSummary>;
  abstract getRun(id: string): Observable<Run>;
  abstract cancelRun(id: string): Observable<Run>;

  abstract listDatasources(): Observable<PageResponse<Datasource>>;
  abstract createDatasource(request: CreateDatasourceRequest): Observable<Datasource>;
  abstract testDatasource(id: string): Observable<DatasourceTestResult>;

  abstract sendChat(request: ChatRequest): Observable<ChatResponse>;

  abstract listMcpTools(): Observable<McpToolsResponse>;
  abstract invokeMcpTool(name: string, request: InvokeMcpToolRequest): Observable<InvokeMcpToolResponse>;

  abstract getHealth(): Observable<HealthResponse>;
  abstract getOpenApiSpec(): Observable<Record<string, unknown>>;
}

import { Observable } from 'rxjs';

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
  WorkflowFilters
} from '../models/api.models';

export abstract class BatchPilotApi {
  abstract listWorkflows(filters?: WorkflowFilters): Observable<PageResponse<Workflow>>;
  abstract createWorkflow(request: CreateWorkflowRequest): Observable<Workflow>;
  abstract getWorkflow(id: string): Observable<Workflow>;
  abstract updateWorkflow(id: string, request: UpdateWorkflowRequest): Observable<Workflow>;
  abstract archiveWorkflow(id: string): Observable<void>;

  abstract listJobs(pageRequest?: PageRequest): Observable<PageResponse<Job>>;

  abstract listRuns(filters?: RunFilters): Observable<PageResponse<Run>>;
  abstract triggerRun(request: TriggerRunRequest): Observable<Run>;
  abstract getRun(id: string): Observable<Run>;
  abstract cancelRun(id: string): Observable<Run>;

  abstract listDatasources(pageRequest?: PageRequest): Observable<PageResponse<Datasource>>;
  abstract getDatasource(id: string): Observable<Datasource>;
  abstract createDatasource(request: CreateDatasourceRequest): Observable<Datasource>;
  abstract updateDatasource(id: string, request: UpdateDatasourceRequest): Observable<Datasource>;
  abstract deactivateDatasource(id: string): Observable<void>;
  abstract testDatasource(id: string): Observable<DatasourceTestResult>;

  abstract sendChat(request: ChatRequest): Observable<ChatResponse>;
  abstract listModelProviders(pageRequest?: PageRequest): Observable<PageResponse<ModelProviderConfig>>;
  abstract createModelProvider(request: CreateModelProviderConfigRequest): Observable<ModelProviderConfig>;

  abstract listMcpTools(): Observable<McpToolsResponse>;
  abstract invokeMcpTool(name: string, request: InvokeMcpToolRequest): Observable<InvokeMcpToolResponse>;
  abstract listMcpAuditLogs(pageRequest?: PageRequest): Observable<PageResponse<McpAuditLog>>;

  abstract getHealth(): Observable<HealthResponse>;
  abstract getOpenApiSpec(): Observable<Record<string, unknown>>;
}

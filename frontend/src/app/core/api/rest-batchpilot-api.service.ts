import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '@env/environment';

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
  WorkflowFilters
} from '../models/api.models';

@Injectable()
export class RestBatchPilotApi extends BatchPilotApi {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {
    super();
  }

  listWorkflows(filters: WorkflowFilters = {}): Observable<PageResponse<Workflow>> {
    return this.http.get<PageResponse<Workflow>>(`${this.baseUrl}/workflows`, { params: this.paramsFrom(filters) });
  }

  createWorkflow(request: CreateWorkflowRequest): Observable<Workflow> {
    return this.http.post<Workflow>(`${this.baseUrl}/workflows`, request);
  }

  getWorkflow(id: string): Observable<Workflow> {
    return this.http.get<Workflow>(`${this.baseUrl}/workflows/${id}`);
  }

  updateWorkflow(id: string, request: UpdateWorkflowRequest): Observable<Workflow> {
    return this.http.put<Workflow>(`${this.baseUrl}/workflows/${id}`, request);
  }

  archiveWorkflow(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/workflows/${id}`);
  }

  listJobs(pageRequest: PageRequest = {}): Observable<PageResponse<Job>> {
    return this.http.get<PageResponse<Job>>(`${this.baseUrl}/jobs`, { params: this.paramsFrom(pageRequest) });
  }

  listRuns(filters: RunFilters = {}): Observable<PageResponse<Run>> {
    return this.http.get<PageResponse<Run>>(`${this.baseUrl}/runs`, { params: this.paramsFrom(filters) });
  }

  triggerRun(request: TriggerRunRequest): Observable<Run> {
    return this.http.post<Run>(`${this.baseUrl}/runs`, request);
  }

  getRun(id: string): Observable<Run> {
    return this.http.get<Run>(`${this.baseUrl}/runs/${id}`);
  }

  cancelRun(id: string): Observable<Run> {
    return this.http.post<Run>(`${this.baseUrl}/runs/${id}/cancel`, {});
  }

  listDatasources(pageRequest: PageRequest = {}): Observable<PageResponse<Datasource>> {
    return this.http.get<PageResponse<Datasource>>(`${this.baseUrl}/datasources`, { params: this.paramsFrom(pageRequest) });
  }

  getDatasource(id: string): Observable<Datasource> {
    return this.http.get<Datasource>(`${this.baseUrl}/datasources/${id}`);
  }

  createDatasource(request: CreateDatasourceRequest): Observable<Datasource> {
    return this.http.post<Datasource>(`${this.baseUrl}/datasources`, request);
  }

  updateDatasource(id: string, request: UpdateDatasourceRequest): Observable<Datasource> {
    return this.http.put<Datasource>(`${this.baseUrl}/datasources/${id}`, request);
  }

  deactivateDatasource(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/datasources/${id}`);
  }

  testDatasource(id: string): Observable<DatasourceTestResult> {
    return this.http.post<DatasourceTestResult>(`${this.baseUrl}/datasources/${id}/test`, {});
  }

  sendChat(request: ChatRequest): Observable<ChatResponse> {
    return this.http.post<ChatResponse>(`${this.baseUrl}/ai/chat`, request);
  }

  listModelProviders(pageRequest: PageRequest = {}): Observable<PageResponse<ModelProviderConfig>> {
    return this.http.get<PageResponse<ModelProviderConfig>>(`${this.baseUrl}/ai/providers`, {
      params: this.paramsFrom(pageRequest)
    });
  }

  createModelProvider(request: CreateModelProviderConfigRequest): Observable<ModelProviderConfig> {
    return this.http.post<ModelProviderConfig>(`${this.baseUrl}/ai/providers`, request);
  }

  listMcpTools(): Observable<McpToolsResponse> {
    return this.http.get<McpToolsResponse>(`${this.baseUrl}/mcp/tools`);
  }

  invokeMcpTool(name: string, request: InvokeMcpToolRequest): Observable<InvokeMcpToolResponse> {
    return this.http.post<InvokeMcpToolResponse>(`${this.baseUrl}/mcp/tools/${name}/invoke`, request);
  }

  listMcpAuditLogs(pageRequest: PageRequest = {}): Observable<PageResponse<McpAuditLog>> {
    return this.http.get<PageResponse<McpAuditLog>>(`${this.baseUrl}/mcp/audit-logs`, {
      params: this.paramsFrom(pageRequest)
    });
  }

  getHealth(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>(`${this.baseUrl}/health`);
  }

  getOpenApiSpec(): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>('/v3/api-docs');
  }

  private paramsFrom(values: PageRequest | RunFilters | WorkflowFilters): HttpParams {
    let params = new HttpParams();
    Object.entries(values).forEach(([key, value]) => {
      if (value !== undefined) {
        params = params.set(key, String(value));
      }
    });
    return params;
  }
}

import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '@env/environment';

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
  WorkflowSummary
} from '../models/api.models';

@Injectable()
export class RestBatchPilotApi extends BatchPilotApi {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {
    super();
  }

  listWorkflows(): Observable<PageResponse<WorkflowSummary>> {
    return this.http.get<PageResponse<WorkflowSummary>>(`${this.baseUrl}/workflows`);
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

  listJobs(): Observable<PageResponse<Job>> {
    return this.http.get<PageResponse<Job>>(`${this.baseUrl}/jobs`);
  }

  registerJob(request: RegisterJobRequest): Observable<Job> {
    return this.http.post<Job>(`${this.baseUrl}/jobs`, request);
  }

  listRuns(filters: RunFilters = {}): Observable<PageResponse<Run>> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined) {
        params = params.set(key, String(value));
      }
    });

    return this.http.get<PageResponse<Run>>(`${this.baseUrl}/runs`, { params });
  }

  triggerRun(request: TriggerRunRequest): Observable<RunSummary> {
    return this.http.post<RunSummary>(`${this.baseUrl}/runs`, request);
  }

  getRun(id: string): Observable<Run> {
    return this.http.get<Run>(`${this.baseUrl}/runs/${id}`);
  }

  cancelRun(id: string): Observable<Run> {
    return this.http.post<Run>(`${this.baseUrl}/runs/${id}/cancel`, {});
  }

  listDatasources(): Observable<PageResponse<Datasource>> {
    return this.http.get<PageResponse<Datasource>>(`${this.baseUrl}/datasources`);
  }

  createDatasource(request: CreateDatasourceRequest): Observable<Datasource> {
    return this.http.post<Datasource>(`${this.baseUrl}/datasources`, request);
  }

  testDatasource(id: string): Observable<DatasourceTestResult> {
    return this.http.post<DatasourceTestResult>(`${this.baseUrl}/datasources/${id}/test`, {});
  }

  sendChat(request: ChatRequest): Observable<ChatResponse> {
    return this.http.post<ChatResponse>(`${this.baseUrl}/ai/chat`, request);
  }

  listMcpTools(): Observable<McpToolsResponse> {
    return this.http.get<McpToolsResponse>(`${this.baseUrl}/mcp/tools`);
  }

  invokeMcpTool(name: string, request: InvokeMcpToolRequest): Observable<InvokeMcpToolResponse> {
    return this.http.post<InvokeMcpToolResponse>(`${this.baseUrl}/mcp/tools/${name}/invoke`, request);
  }

  getHealth(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>('/actuator/health');
  }

  getOpenApiSpec(): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>('/v3/api-docs');
  }
}

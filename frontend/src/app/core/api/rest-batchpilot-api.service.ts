import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, Observable } from 'rxjs';

import { environment } from '@env/environment';

import { ApiRoutes } from './api-routes';
import { handleApiError } from './api-error';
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
  private readonly routes = new ApiRoutes(environment.apiBaseUrl);

  constructor(private readonly http: HttpClient) {
    super();
  }

  listWorkflows(filters: WorkflowFilters = {}): Observable<PageResponse<Workflow>> {
    return this.http
      .get<PageResponse<Workflow>>(this.routes.workflows(), { params: this.paramsFrom(filters) })
      .pipe(catchError(handleApiError));
  }

  createWorkflow(request: CreateWorkflowRequest): Observable<Workflow> {
    return this.http.post<Workflow>(this.routes.workflows(), request).pipe(catchError(handleApiError));
  }

  getWorkflow(id: string): Observable<Workflow> {
    return this.http.get<Workflow>(this.routes.workflow(id)).pipe(catchError(handleApiError));
  }

  updateWorkflow(id: string, request: UpdateWorkflowRequest): Observable<Workflow> {
    return this.http.put<Workflow>(this.routes.workflow(id), request).pipe(catchError(handleApiError));
  }

  archiveWorkflow(id: string): Observable<void> {
    return this.http.delete<void>(this.routes.workflow(id)).pipe(catchError(handleApiError));
  }

  listJobs(pageRequest: PageRequest = {}): Observable<PageResponse<Job>> {
    return this.http
      .get<PageResponse<Job>>(this.routes.jobs(), { params: this.paramsFrom(pageRequest) })
      .pipe(catchError(handleApiError));
  }

  listRuns(filters: RunFilters = {}): Observable<PageResponse<Run>> {
    return this.http
      .get<PageResponse<Run>>(this.routes.runs(), { params: this.paramsFrom(filters) })
      .pipe(catchError(handleApiError));
  }

  triggerRun(request: TriggerRunRequest): Observable<Run> {
    return this.http.post<Run>(this.routes.runs(), request).pipe(catchError(handleApiError));
  }

  getRun(id: string): Observable<Run> {
    return this.http.get<Run>(this.routes.run(id)).pipe(catchError(handleApiError));
  }

  cancelRun(id: string): Observable<Run> {
    return this.http.post<Run>(this.routes.cancelRun(id), {}).pipe(catchError(handleApiError));
  }

  listDatasources(pageRequest: PageRequest = {}): Observable<PageResponse<Datasource>> {
    return this.http
      .get<PageResponse<Datasource>>(this.routes.datasources(), { params: this.paramsFrom(pageRequest) })
      .pipe(catchError(handleApiError));
  }

  getDatasource(id: string): Observable<Datasource> {
    return this.http.get<Datasource>(this.routes.datasource(id)).pipe(catchError(handleApiError));
  }

  createDatasource(request: CreateDatasourceRequest): Observable<Datasource> {
    return this.http.post<Datasource>(this.routes.datasources(), request).pipe(catchError(handleApiError));
  }

  updateDatasource(id: string, request: UpdateDatasourceRequest): Observable<Datasource> {
    return this.http.put<Datasource>(this.routes.datasource(id), request).pipe(catchError(handleApiError));
  }

  deactivateDatasource(id: string): Observable<void> {
    return this.http.delete<void>(this.routes.datasource(id)).pipe(catchError(handleApiError));
  }

  testDatasource(id: string): Observable<DatasourceTestResult> {
    return this.http.post<DatasourceTestResult>(this.routes.testDatasource(id), {}).pipe(catchError(handleApiError));
  }

  sendChat(request: ChatRequest): Observable<ChatResponse> {
    return this.http.post<ChatResponse>(this.routes.aiChat(), request).pipe(catchError(handleApiError));
  }

  listModelProviders(pageRequest: PageRequest = {}): Observable<PageResponse<ModelProviderConfig>> {
    return this.http
      .get<PageResponse<ModelProviderConfig>>(this.routes.aiProviders(), {
        params: this.paramsFrom(pageRequest)
      })
      .pipe(catchError(handleApiError));
  }

  createModelProvider(request: CreateModelProviderConfigRequest): Observable<ModelProviderConfig> {
    return this.http.post<ModelProviderConfig>(this.routes.aiProviders(), request).pipe(catchError(handleApiError));
  }

  listMcpTools(): Observable<McpToolsResponse> {
    return this.http.get<McpToolsResponse>(this.routes.mcpTools()).pipe(catchError(handleApiError));
  }

  invokeMcpTool(name: string, request: InvokeMcpToolRequest): Observable<InvokeMcpToolResponse> {
    return this.http.post<InvokeMcpToolResponse>(this.routes.invokeMcpTool(name), request).pipe(catchError(handleApiError));
  }

  listMcpAuditLogs(pageRequest: PageRequest = {}): Observable<PageResponse<McpAuditLog>> {
    return this.http
      .get<PageResponse<McpAuditLog>>(this.routes.mcpAuditLogs(), {
        params: this.paramsFrom(pageRequest)
      })
      .pipe(catchError(handleApiError));
  }

  getHealth(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>(this.routes.health()).pipe(catchError(handleApiError));
  }

  getOpenApiSpec(): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(this.routes.openApiSpec()).pipe(catchError(handleApiError));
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

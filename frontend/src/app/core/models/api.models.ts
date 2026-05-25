export interface PageResponse<T> {
  readonly content: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
}

export interface PageRequest {
  readonly page?: number;
  readonly size?: number;
}

export interface WorkflowFilters extends PageRequest {
  readonly status?: WorkflowStatus;
}

export type WorkflowStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
export type WorkflowStepType = 'BATCH_JOB' | 'TRANSFORM' | 'CONDITION';

export interface WorkflowResponse {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly version: number;
  readonly status: WorkflowStatus;
  readonly steps: readonly WorkflowStep[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface WorkflowStep {
  readonly id: string;
  readonly name: string;
  readonly type: WorkflowStepType;
  readonly dependsOn: readonly string[];
}

export type Workflow = WorkflowResponse;

export interface CreateWorkflowRequest {
  readonly name: string;
  readonly description: string;
  readonly steps: readonly WorkflowStep[];
}

export type UpdateWorkflowRequest = CreateWorkflowRequest;

export type JobStatus = 'REGISTERED';

export interface Job {
  readonly id: string;
  readonly name: string;
  readonly workflowId: string | null;
  readonly stepName: string;
  readonly status: JobStatus;
}

export type RunStatus = 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
export type RunStepStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';

export interface RunStep {
  readonly stepId: string;
  readonly status: RunStepStatus;
  readonly batchJobExecutionId: number | null;
  readonly errorMessage: string | null;
  readonly startedAt?: string;
  readonly completedAt?: string;
}

export interface Run {
  readonly id: string;
  readonly workflowId: string;
  readonly status: RunStatus;
  readonly startedAt?: string;
  readonly completedAt?: string;
  readonly steps: readonly RunStep[];
}

export interface RunFilters extends PageRequest {
  readonly workflowId?: string;
  readonly status?: RunStatus;
}

export interface TriggerRunRequest {
  readonly workflowId: string;
  readonly parameters: Record<string, unknown>;
}

export type DatasourceType = 'H2' | 'POSTGRESQL' | 'ORACLE' | 'MYSQL' | 'SQLSERVER' | 'REST' | 'FILE' | 'S3';
export type DatasourceStatus = 'ACTIVE' | 'INACTIVE';

export type ConnectionProperties = Record<string, string | number | boolean | null>;

export interface Datasource {
  readonly id: string;
  readonly name: string;
  readonly type: DatasourceType;
  readonly status: DatasourceStatus;
  readonly connectionProperties: ConnectionProperties;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateDatasourceRequest {
  readonly name: string;
  readonly type: DatasourceType;
  readonly connectionProperties: ConnectionProperties;
}

export type UpdateDatasourceRequest = CreateDatasourceRequest;

export interface DatasourceTestResult {
  readonly success: boolean;
  readonly message: string;
  readonly latencyMs: number;
}

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  readonly role: ChatRole;
  readonly content: string;
}

export interface ChatRequest {
  readonly messages: readonly ChatMessage[];
  readonly model: string;
  readonly tools: readonly string[];
}

export interface ChatResponse {
  readonly id: string;
  readonly model: string;
  readonly message: ChatMessage;
  readonly toolCalls: readonly ChatToolCall[];
}

export interface ChatToolCall {
  readonly name: string;
  readonly arguments: Record<string, unknown>;
}

export interface McpTool {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Record<string, unknown>;
}

export interface McpToolsResponse {
  readonly tools: readonly McpTool[];
}

export interface InvokeMcpToolRequest {
  readonly arguments: Record<string, unknown>;
}

export interface InvokeMcpToolResponse {
  readonly result: Record<string, unknown>;
  readonly error: string | null;
}

export interface HealthResponse {
  readonly status: string;
  readonly components?: Record<string, unknown>;
}

export type ModelProviderType = 'OLLAMA' | 'MISTRAL' | 'HUGGING_FACE';

export interface ModelProviderConfig {
  readonly id: string;
  readonly name: string;
  readonly providerType: ModelProviderType;
  readonly modelName: string;
  readonly baseUrl: string;
  readonly properties: Record<string, unknown>;
  readonly active: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateModelProviderConfigRequest {
  readonly name: string;
  readonly providerType: ModelProviderType;
  readonly modelName: string;
  readonly baseUrl: string;
  readonly properties: Record<string, unknown>;
}

export interface McpAuditLog {
  readonly id: string;
  readonly toolName: string;
  readonly requester?: string;
  readonly arguments: string;
  readonly result: string;
  readonly errorMessage: string | null;
  readonly invokedAt: string;
}

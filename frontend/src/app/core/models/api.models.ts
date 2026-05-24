export interface PageResponse<T> {
  readonly content: readonly T[];
  readonly page?: number;
  readonly size?: number;
  readonly totalElements?: number;
}

export type WorkflowStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
export type WorkflowStepType = 'BATCH_JOB' | 'TRANSFORM' | 'CONDITION';

export interface WorkflowSummary {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly version: number;
  readonly status: WorkflowStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface WorkflowStep {
  readonly id: string;
  readonly name: string;
  readonly type: WorkflowStepType;
  readonly dependsOn: readonly string[];
}

export interface Workflow extends WorkflowSummary {
  readonly steps: readonly WorkflowStep[];
}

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
  readonly workflowId: string;
  readonly stepName: string;
  readonly status: JobStatus;
}

export interface RegisterJobRequest {
  readonly name: string;
  readonly workflowId: string;
  readonly stepName: string;
  readonly jobConfiguration: Record<string, unknown>;
}

export type RunStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
export type RunStepStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SKIPPED';

export interface RunStep {
  readonly stepId: string;
  readonly status: RunStepStatus;
  readonly batchJobExecutionId?: number;
}

export interface Run {
  readonly id: string;
  readonly workflowId: string;
  readonly status: RunStatus;
  readonly startedAt?: string;
  readonly completedAt?: string;
  readonly steps: readonly RunStep[];
}

export interface RunSummary {
  readonly id: string;
  readonly workflowId: string;
  readonly status: RunStatus;
}

export interface RunFilters {
  readonly workflowId?: string;
  readonly status?: RunStatus;
  readonly page?: number;
  readonly size?: number;
}

export interface TriggerRunRequest {
  readonly workflowId: string;
  readonly parameters: Record<string, unknown>;
}

export type DatasourceType = 'POSTGRESQL' | 'MYSQL' | 'H2' | 'CSV' | 'S3';
export type DatasourceStatus = 'ACTIVE' | 'INACTIVE';

export interface Datasource {
  readonly id: string;
  readonly name: string;
  readonly type: DatasourceType;
  readonly status: DatasourceStatus;
  readonly createdAt: string;
}

export interface CreateDatasourceRequest {
  readonly name: string;
  readonly type: DatasourceType;
  readonly connectionProperties: {
    readonly url?: string;
    readonly username?: string;
    readonly password?: string;
    readonly bucket?: string;
    readonly path?: string;
  };
}

export interface DatasourceTestResult {
  readonly success: boolean;
  readonly message: string;
  readonly latencyMs: number;
}

export type ChatRole = 'system' | 'user' | 'assistant' | 'tool';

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
  readonly toolCalls: readonly unknown[];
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

export interface ModelProvider {
  readonly id: string;
  readonly name: string;
  readonly type: 'OPENAI' | 'ANTHROPIC' | 'OLLAMA' | 'LOCAL';
  readonly status: 'CONNECTED' | 'NEEDS_CONFIGURATION' | 'DISABLED';
  readonly defaultModel: string;
}

export interface AuditLogEntry {
  readonly id: string;
  readonly actor: string;
  readonly action: string;
  readonly target: string;
  readonly severity: 'INFO' | 'WARNING' | 'ERROR';
  readonly createdAt: string;
}

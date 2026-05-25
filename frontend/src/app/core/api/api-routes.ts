export class ApiRoutes {
  constructor(private readonly baseUrl: string) {}

  workflows(): string {
    return `${this.baseUrl}/workflows`;
  }

  workflow(id: string): string {
    return `${this.workflows()}/${encodeURIComponent(id)}`;
  }

  jobs(): string {
    return `${this.baseUrl}/jobs`;
  }

  runs(): string {
    return `${this.baseUrl}/runs`;
  }

  run(id: string): string {
    return `${this.runs()}/${encodeURIComponent(id)}`;
  }

  cancelRun(id: string): string {
    return `${this.run(id)}/cancel`;
  }

  datasources(): string {
    return `${this.baseUrl}/datasources`;
  }

  datasource(id: string): string {
    return `${this.datasources()}/${encodeURIComponent(id)}`;
  }

  testDatasource(id: string): string {
    return `${this.datasource(id)}/test`;
  }

  aiChat(): string {
    return `${this.baseUrl}/ai/chat`;
  }

  aiProviders(): string {
    return `${this.baseUrl}/ai/providers`;
  }

  mcpTools(): string {
    return `${this.baseUrl}/mcp/tools`;
  }

  invokeMcpTool(name: string): string {
    return `${this.mcpTools()}/${encodeURIComponent(name)}/invoke`;
  }

  mcpAuditLogs(): string {
    return `${this.baseUrl}/mcp/audit-logs`;
  }

  health(): string {
    return `${this.baseUrl}/health`;
  }

  openApiSpec(): string {
    return '/v3/api-docs';
  }
}

import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { BatchPilotApi } from '@core/api/batchpilot-api';

@Component({
  selector: 'bp-audit-logs',
  standalone: true,
  imports: [AsyncPipe, DatePipe],
  template: `
    <div class="page-stack">
      <div class="section-header">
        <div>
          <h2>MCP Audit Logs</h2>
          <p>Tool invocation audit records from /api/v1/mcp/audit-logs.</p>
        </div>
      </div>

      @if (auditLogs$ | async; as auditLogs) {
        <section class="table">
          <div class="table-row header">
            <span>Tool</span>
            <span>Arguments</span>
            <span>Result</span>
            <span>Invoked</span>
            <span>Status</span>
          </div>
          @for (entry of auditLogs.content; track entry.id) {
            <div class="table-row">
              <strong>{{ entry.toolName }}</strong>
              <span class="muted">{{ entry.arguments }}</span>
              <span class="muted">{{ entry.result }}</span>
              <span class="muted">{{ entry.invokedAt | date: 'short' }}</span>
              <span class="status {{ entry.errorMessage ? 'error' : 'completed' }}">
                {{ entry.errorMessage ? 'ERROR' : 'OK' }}
              </span>
            </div>
          }
        </section>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AuditLogsComponent {
  private readonly api = inject(BatchPilotApi);

  protected readonly auditLogs$ = this.api.listMcpAuditLogs();
}

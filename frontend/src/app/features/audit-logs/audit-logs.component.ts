import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { BehaviorSubject, switchMap } from 'rxjs';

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
          <p>Paged tool invocation audit records from /api/v1/mcp/audit-logs.</p>
        </div>
        <button class="ghost-button" type="button" (click)="loadPage(page())">Refresh</button>
      </div>

      @if (auditLogs$ | async; as auditLogs) {
        <section class="table">
          <div class="table-row header">
            <span>Tool</span>
            <span>Requester</span>
            <span>Arguments</span>
            <span>Result</span>
            <span>Invoked</span>
            <span>Status</span>
          </div>
          @for (entry of auditLogs.content; track entry.id) {
            <div class="table-row">
              <strong>{{ entry.toolName }}</strong>
              <span class="muted">{{ entry.requester || 'unknown' }}</span>
              <span class="muted">{{ entry.arguments }}</span>
              <span class="muted">{{ entry.result }}</span>
              <span class="muted">{{ entry.invokedAt | date: 'short' }}</span>
              <span class="status {{ entry.errorMessage ? 'error' : 'completed' }}">
                {{ entry.errorMessage ? 'ERROR' : 'OK' }}
              </span>
            </div>
          }
        </section>

        <div class="toolbar">
          <button class="ghost-button" type="button" (click)="previousPage()" [disabled]="page() === 0">Previous</button>
          <span class="chip">Page {{ auditLogs.page + 1 }} · {{ auditLogs.totalElements }} total</span>
          <button class="ghost-button" type="button" (click)="nextPage(auditLogs.totalElements, auditLogs.size)">Next</button>
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AuditLogsComponent {
  private readonly api = inject(BatchPilotApi);
  private readonly pageRequest$ = new BehaviorSubject({ page: 0, size: 20 });

  protected readonly page = signal(0);
  protected readonly auditLogs$ = this.pageRequest$.pipe(switchMap((request) => this.api.listMcpAuditLogs(request)));

  protected previousPage(): void {
    this.loadPage(Math.max(0, this.page() - 1));
  }

  protected nextPage(totalElements: number, size: number): void {
    const next = this.page() + 1;
    if (next * size < totalElements) {
      this.loadPage(next);
    }
  }

  protected loadPage(page: number): void {
    this.page.set(page);
    this.pageRequest$.next({ page, size: 20 });
  }
}

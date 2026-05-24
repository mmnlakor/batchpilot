import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';

import { AuditLogEntry } from '@core/models/api.models';

@Component({
  selector: 'bp-audit-logs',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="page-stack">
      <div class="section-header">
        <div>
          <h2>Audit Logs</h2>
          <p>Frontend-ready audit timeline for backend security events.</p>
        </div>
      </div>

      <section class="table">
        <div class="table-row header">
          <span>Actor</span>
          <span>Action</span>
          <span>Target</span>
          <span>Time</span>
          <span>Severity</span>
        </div>
        @for (entry of entries; track entry.id) {
          <div class="table-row">
            <strong>{{ entry.actor }}</strong>
            <span>{{ entry.action }}</span>
            <span class="muted">{{ entry.target }}</span>
            <span class="muted">{{ entry.createdAt | date: 'short' }}</span>
            <span class="status {{ entry.severity.toLowerCase() }}">{{ entry.severity }}</span>
          </div>
        }
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AuditLogsComponent {
  protected readonly entries: readonly AuditLogEntry[] = [
    {
      id: 'audit-1',
      actor: 'nisha',
      action: 'Triggered run',
      target: 'Nightly Ledger Reconciliation',
      severity: 'INFO',
      createdAt: '2026-05-24T18:24:10Z'
    },
    {
      id: 'audit-2',
      actor: 'system',
      action: 'Step failed',
      target: 'Risk Score Refresh / score',
      severity: 'ERROR',
      createdAt: '2026-05-24T00:21:04Z'
    }
  ];
}

import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { BatchPilotApi } from '@core/api/batchpilot-api';

@Component({
  selector: 'bp-workflows',
  standalone: true,
  imports: [AsyncPipe, DatePipe, RouterLink],
  template: `
    <div class="page-stack">
      <div class="section-header">
        <div>
          <h2>Workflow Definitions</h2>
          <p>Versioned workflow graphs mapped to Spring Batch job steps.</p>
        </div>
        <div class="toolbar">
          <a class="primary-button" routerLink="/designer">New workflow</a>
        </div>
      </div>

      @if (workflows$ | async; as workflows) {
        <section class="table">
          <div class="table-row header">
            <span>Name</span>
            <span>Status</span>
            <span>Version</span>
            <span>Updated</span>
            <span></span>
          </div>
          @for (workflow of workflows.content; track workflow.id) {
            <div class="table-row">
              <div>
                <strong>{{ workflow.name }}</strong>
                <p class="muted">{{ workflow.description }}</p>
              </div>
              <span class="status {{ workflow.status.toLowerCase() }}">{{ workflow.status }}</span>
              <span>v{{ workflow.version }}</span>
              <span class="muted">{{ workflow.updatedAt | date: 'short' }}</span>
              <a class="ghost-button" [routerLink]="['/workflows', workflow.id, 'designer']">Design</a>
            </div>
          }
        </section>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkflowsComponent {
  private readonly api = inject(BatchPilotApi);

  protected readonly workflows$ = this.api.listWorkflows();
}

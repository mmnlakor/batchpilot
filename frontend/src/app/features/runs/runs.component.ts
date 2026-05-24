import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { combineLatest, map } from 'rxjs';

import { BatchPilotApi } from '@core/api/batchpilot-api';

@Component({
  selector: 'bp-runs',
  standalone: true,
  imports: [AsyncPipe, DatePipe],
  template: `
    @if (viewModel$ | async; as vm) {
      <div class="page-stack">
        <div class="section-header">
          <div>
            <h2>Runs</h2>
            <p>Execution state, step progression, and cancellation controls.</p>
          </div>
          <button class="primary-button" type="button">Trigger run</button>
        </div>

        <section class="table">
          <div class="table-row header">
            <span>Run</span>
            <span>Workflow</span>
            <span>Status</span>
            <span>Started</span>
            <span>Steps</span>
          </div>
          @for (run of vm.runs; track run.id) {
            <div class="table-row">
              <strong>{{ run.id }}</strong>
              <span class="muted">{{ vm.workflowNames.get(run.workflowId) ?? run.workflowId }}</span>
              <span class="status {{ run.status.toLowerCase() }}">{{ run.status }}</span>
              <span class="muted">{{ run.startedAt | date: 'short' }}</span>
              <span>{{ completedSteps(run.steps) }}/{{ run.steps.length }}</span>
            </div>
          }
        </section>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RunsComponent {
  private readonly api = inject(BatchPilotApi);

  protected readonly viewModel$ = combineLatest({
    workflows: this.api.listWorkflows(),
    runs: this.api.listRuns()
  }).pipe(
    map(({ workflows, runs }) => ({
      workflowNames: new Map(workflows.content.map((workflow) => [workflow.id, workflow.name])),
      runs: runs.content
    }))
  );

  protected completedSteps(steps: readonly { status: string }[]): number {
    return steps.filter((step) => step.status === 'COMPLETED').length;
  }
}

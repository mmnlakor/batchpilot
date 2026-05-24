import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { combineLatest, map } from 'rxjs';

import { BatchPilotApi } from '@core/api/batchpilot-api';

@Component({
  selector: 'bp-dashboard',
  standalone: true,
  imports: [AsyncPipe, DatePipe, RouterLink],
  template: `
    @if (viewModel$ | async; as vm) {
      <div class="page-stack">
        <div class="metrics-grid">
          <article class="metric">
            <span>Active workflows</span>
            <strong>{{ vm.activeWorkflows }}</strong>
          </article>
          <article class="metric">
            <span>Runs today</span>
            <strong>{{ vm.runsToday }}</strong>
          </article>
          <article class="metric">
            <span>Failure rate</span>
            <strong>{{ vm.failureRate }}%</strong>
          </article>
          <article class="metric">
            <span>Connected data sources</span>
            <strong>{{ vm.activeDatasources }}</strong>
          </article>
        </div>

        <div class="grid-2">
          <section class="panel">
            <div class="section-header">
              <div>
                <h2>Recent Runs</h2>
                <p>Current execution health across workflow runs.</p>
              </div>
              <a class="ghost-button" routerLink="/runs">View all</a>
            </div>

            <div class="table">
              <div class="table-row header">
                <span>Run</span>
                <span>Workflow</span>
                <span>Status</span>
                <span>Started</span>
                <span></span>
              </div>
              @for (run of vm.runs; track run.id) {
                <div class="table-row">
                  <strong>{{ run.id }}</strong>
                  <span class="muted">{{ vm.workflowNames.get(run.workflowId) ?? run.workflowId }}</span>
                  <span class="status {{ run.status.toLowerCase() }}">{{ run.status }}</span>
                  <span class="muted">{{ run.startedAt | date: 'short' }}</span>
                  <a class="ghost-button" routerLink="/runs">Inspect</a>
                </div>
              }
            </div>
          </section>

          <section class="panel">
            <div class="section-header">
              <div>
                <h2>Operational Snapshot</h2>
                <p>Mocked locally until the backend is running.</p>
              </div>
            </div>

            <div class="grid-3">
              @for (item of vm.snapshot; track item.label) {
                <article class="card panel">
                  <h3>{{ item.label }}</h3>
                  <p class="muted">{{ item.value }}</p>
                </article>
              }
            </div>
          </section>
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent {
  private readonly api = inject(BatchPilotApi);

  protected readonly viewModel$ = combineLatest({
    workflows: this.api.listWorkflows(),
    runs: this.api.listRuns(),
    datasources: this.api.listDatasources()
  }).pipe(
    map(({ workflows, runs, datasources }) => {
      const failedRuns = runs.content.filter((run) => run.status === 'FAILED').length;
      const workflowNames = new Map(workflows.content.map((workflow) => [workflow.id, workflow.name]));
      return {
        activeWorkflows: workflows.content.filter((workflow) => workflow.status === 'ACTIVE').length,
        runsToday: runs.content.length,
        failureRate: runs.content.length === 0 ? 0 : Math.round((failedRuns / runs.content.length) * 100),
        activeDatasources: datasources.content.filter((datasource) => datasource.status === 'ACTIVE').length,
        workflowNames,
        runs: runs.content,
        snapshot: [
          { label: 'Queue posture', value: 'No backlog beyond currently running workflow steps.' },
          { label: 'AI readiness', value: 'Assistant tools are available through the MCP endpoint.' },
          { label: 'API contract', value: 'REST client targets /api/v1 with mock fallback enabled.' }
        ]
      };
    })
  );

}

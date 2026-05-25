import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { combineLatest, map } from 'rxjs';

import { BatchPilotApi } from '@core/api/batchpilot-api';
import { environment } from '@env/environment';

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

        <div class="dashboard-stack">
          <section class="panel">
            <div class="section-header">
              <div>
                <h2>Recent Runs</h2>
                <p>Current execution health across workflow runs.</p>
              </div>
              <a class="ghost-button" routerLink="/runs">View all</a>
            </div>

            <div class="table table-runs">
              <div class="table-row header">
                <span>Run</span>
                <span>Workflow</span>
                <span>Status</span>
                <span>Started</span>
                <span></span>
              </div>
              @for (run of vm.runs; track run.id) {
                <div class="table-row">
                  <strong class="cell-clip" [title]="run.id">{{ run.id }}</strong>
                  <span class="muted cell-clip" [title]="vm.workflowLabel(run)">{{ vm.workflowLabel(run) }}</span>
                  <span class="status {{ run.status.toLowerCase() }}">{{ run.status }}</span>
                  <span class="muted cell-clip">{{ run.startedAt | date: 'short' }}</span>
                  <a class="ghost-button table-action" routerLink="/runs">Inspect</a>
                </div>
              }
            </div>
          </section>

          <section class="panel dashboard-snapshot">
            <div class="section-header">
              <h2>Operational Snapshot</h2>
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
      const workflowLabel = (run: (typeof runs.content)[number]): string =>
        workflowNames.get(run.workflowId) ?? run.workflowId;

      const apiContract = environment.useMockApi
        ? 'Mock client enabled in environment.ts (useMockApi: true).'
        : `REST client calling ${environment.apiBaseUrl}.`;

      return {
        activeWorkflows: workflows.content.filter((workflow) => workflow.status === 'ACTIVE').length,
        runsToday: runs.content.length,
        failureRate: runs.content.length === 0 ? 0 : Math.round((failedRuns / runs.content.length) * 100),
        activeDatasources: datasources.content.filter((datasource) => datasource.status === 'ACTIVE').length,
        workflowNames,
        workflowLabel,
        runs: runs.content.slice(0, 8),
        snapshot: [
          { label: 'Queue posture', value: 'No backlog beyond currently running workflow steps.' },
          { label: 'AI readiness', value: 'Assistant tools are available through the MCP endpoint.' },
          { label: 'API contract', value: apiContract }
        ]
      };
    })
  );

}

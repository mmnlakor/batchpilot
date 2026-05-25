import { AsyncPipe, DatePipe, NgClass } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import {
  BehaviorSubject,
  catchError,
  combineLatest,
  filter,
  finalize,
  interval,
  map,
  of,
  startWith,
  switchMap,
  tap
} from 'rxjs';

import { BatchPilotApi } from '@core/api/batchpilot-api';
import { PageResponse, Run, RunStatus, Workflow } from '@core/models/api.models';

import {
  buildGanttBars,
  buildRunExplorerEvents,
  ganttAxisLabels,
  RunExplorerEvent,
  shortRunId,
  stepsByStatus
} from './run-explorer.util';
import { formatRunDuration } from './run-log.util';

@Component({
  selector: 'bp-runs',
  standalone: true,
  imports: [AsyncPipe, DatePipe, NgClass, ReactiveFormsModule],
  template: `
    @if (viewModel$ | async; as vm) {
      <div class="page-stack runs-page-compact">
        <div class="runs-toolbar" [formGroup]="filtersForm">
            <select formControlName="workflowId">
              <option value="">All workflows</option>
              @for (workflow of vm.workflows; track workflow.id) {
                <option [value]="workflow.id">{{ workflow.name }}</option>
              }
            </select>
            <select formControlName="status">
              <option value="">All statuses</option>
              @for (status of runStatuses; track status) {
                <option [value]="status">{{ status }}</option>
              }
            </select>
            <button class="ghost-button" type="button" (click)="applyFilters()">Apply</button>
            <button class="primary-button" type="button" (click)="triggerRun()">Trigger run</button>
        </div>

        @if (error(); as message) {
          <p class="notice error-text">{{ message }}</p>
        }
        @if (lastRun(); as run) {
          <p class="notice">Run {{ run.id }} returned with status {{ run.status }}.</p>
        }

        @if (selectedRun(); as run) {
          <div class="run-explorer-run page-stack">
            <div class="run-explorer-run-toolbar">
              <button class="ghost-button" type="button" (click)="clearSelectedRun()">← Back to run list</button>
              @if (run.status === 'RUNNING') {
                <button class="ghost-button" type="button" (click)="cancelSelectedRun()">Cancel run</button>
              }
              <button class="ghost-button" type="button" (click)="refreshSelectedRun()">Refresh</button>
            </div>

            <header class="run-explorer-run-header panel">
              <div class="run-explorer-run-title">
                <h2>{{ shortId(run.id) }}</h2>
                <span class="status {{ run.status.toLowerCase() }}">{{ runStatusDisplayLabel(run.status) }}</span>
                @if (run.status === 'RUNNING') {
                  <span class="chip live-chip"><span class="pulse"></span> Live</span>
                }
              </div>
              <p class="muted">
                Run of {{ vm.workflowNames.get(run.workflowId) ?? run.workflowId }}
                <span class="mono-chip">{{ run.workflowId }}</span>
              </p>
              <div class="run-explorer-run-meta">
                <div>
                  <span class="meta-label">Started</span>
                  <strong>{{ run.startedAt | date: 'medium' }}</strong>
                </div>
                <div>
                  <span class="meta-label">Ended</span>
                  <strong>{{ run.completedAt ? (run.completedAt | date: 'medium') : '—' }}</strong>
                </div>
                <div>
                  <span class="meta-label">Duration</span>
                  <strong>{{ formatDuration(run) }}</strong>
                </div>
              </div>
            </header>

            <div class="run-explorer-middle">
              <section class="panel run-explorer-gantt-panel">
                <div class="run-explorer-gantt-toolbar">
                  <label class="run-explorer-check">
                    <input type="checkbox" [checked]="hideNotStarted()" (change)="hideNotStarted.set($any($event.target).checked)">
                    Hide not started steps
                  </label>
                </div>
                <div class="run-explorer-gantt-axis">
                  @for (label of ganttLabels(run); track label) {
                    <span>{{ label }}</span>
                  }
                </div>
                <div class="run-explorer-gantt-body">
                  @for (bar of visibleGanttBars(run, vm.stepLabels); track bar.stepId) {
                    <div class="run-explorer-gantt-row">
                      <span class="run-explorer-gantt-label cell-clip" [title]="bar.label">{{ bar.label }}</span>
                      <div class="run-explorer-gantt-track">
                        @if (bar.widthPercent > 0) {
                          <span
                            class="run-explorer-gantt-bar status-{{ bar.status.toLowerCase() }}"
                            [style.left.%]="bar.leftPercent"
                            [style.width.%]="bar.widthPercent"
                            [title]="bar.stepId"
                          ></span>
                        }
                      </div>
                    </div>
                  }
                </div>
              </section>

              <aside class="panel run-explorer-status-panel">
                <h4>Not executed</h4>
                @if (groupRunSteps(run.steps).pending.length === 0) {
                  <p class="muted">No steps are waiting to execute.</p>
                } @else {
                  <ul>
                    @for (step of groupRunSteps(run.steps).pending; track step.stepId) {
                      <li>{{ vm.stepLabels.get(step.stepId) ?? step.stepId }}</li>
                    }
                  </ul>
                }
                <h4>Executing</h4>
                @if (groupRunSteps(run.steps).running.length === 0) {
                  <p class="muted">No steps are currently executing.</p>
                } @else {
                  <ul>
                    @for (step of groupRunSteps(run.steps).running; track step.stepId) {
                      <li>{{ vm.stepLabels.get(step.stepId) ?? step.stepId }}</li>
                    }
                  </ul>
                }
                <h4>Errored</h4>
                @if (groupRunSteps(run.steps).failed.length === 0) {
                  <p class="muted">No steps have errors.</p>
                } @else {
                  <ul>
                    @for (step of groupRunSteps(run.steps).failed; track step.stepId) {
                      <li>{{ vm.stepLabels.get(step.stepId) ?? step.stepId }}</li>
                    }
                  </ul>
                }
              </aside>
            </div>

            <section class="panel run-explorer-events-panel">
              <div class="run-explorer-events-toolbar">
                <input
                  class="run-explorer-filter"
                  type="search"
                  placeholder="Filter events..."
                  [value]="eventFilter()"
                  (input)="eventFilter.set($any($event.target).value)"
                >
                <div class="run-explorer-level-toggles">
                  @for (level of logLevels; track level) {
                    <button
                      type="button"
                      class="chip"
                      [ngClass]="{ active: activeLevels().has(level) }"
                      (click)="toggleLevel(level)"
                    >
                      {{ level }}
                    </button>
                  }
                </div>
              </div>
              <div class="run-explorer-events-table">
                <div class="run-explorer-events-header">
                  <span>Step</span>
                  <span>Event type</span>
                  <span>Info</span>
                  <span>Timestamp</span>
                </div>
                @for (event of filteredEvents(run); track event.timestamp + event.eventType + (event.stepKey ?? '') ) {
                  <div
                    class="run-explorer-events-row"
                    [ngClass]="{ selected: selectedStepId() === event.stepKey }"
                    (click)="selectEventStep(event)"
                  >
                    <span class="cell-clip" [title]="eventStepLabel(event, vm.stepLabels)">
                      {{ eventStepLabel(event, vm.stepLabels) }}
                    </span>
                    <span class="event-type event-{{ event.eventType.toLowerCase() }}">{{ event.eventType }}</span>
                    <span class="event-info">{{ event.info }}</span>
                    <time>{{ event.timestamp | date: 'HH:mm:ss.SSS' }}</time>
                  </div>
                } @empty {
                  <p class="muted run-explorer-events-empty">No events match the current filters.</p>
                }
              </div>
            </section>
          </div>
        } @else {
          <section class="panel runs-list-only">
            <div class="section-header compact">
              <h3>Run list</h3>
              <button class="ghost-button" type="button" (click)="loadPage(page())">Refresh</button>
            </div>

            @if (loading()) {
                <p class="muted">Loading runs...</p>
              } @else if (vm.runs.content.length === 0) {
                <p class="muted">No runs match the current filters.</p>
              } @else {
                <div class="table table-runs">
                  <div class="table-row header">
                    <span>Run</span>
                    <span>Workflow</span>
                    <span>Status</span>
                    <span>Started</span>
                    <span>Steps</span>
                  </div>
                  @for (run of vm.runs.content; track run.id) {
                    <div class="table-row">
                      <strong class="cell-clip" [title]="run.id">{{ run.id }}</strong>
                      <span class="muted cell-clip" [title]="vm.workflowNames.get(run.workflowId) ?? run.workflowId">
                        {{ vm.workflowNames.get(run.workflowId) ?? run.workflowId }}
                      </span>
                      <span class="status {{ run.status.toLowerCase() }}">{{ run.status }}</span>
                      <span class="muted">{{ run.startedAt | date: 'short' }}</span>
                      <div class="toolbar">
                        <span>{{ completedSteps(run) }}/{{ run.steps.length }}</span>
                        <button class="ghost-button" type="button" (click)="selectRun(run.id)">Details</button>
                      </div>
                    </div>
                  }
                </div>
              }

            <div class="toolbar">
              <button class="ghost-button" type="button" (click)="previousPage()" [disabled]="page() === 0">Previous</button>
              <span class="chip">Page {{ vm.runs.page + 1 }} · {{ vm.runs.totalElements }} total</span>
              <button class="ghost-button" type="button" (click)="nextPage(vm.runs.totalElements, vm.runs.size)">Next</button>
            </div>
          </section>
        }
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RunsComponent {
  private readonly api = inject(BatchPilotApi);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly request$ = new BehaviorSubject({
    page: 0,
    size: 20,
    workflowId: undefined as string | undefined,
    status: undefined as RunStatus | undefined
  });

  protected readonly runStatuses: readonly RunStatus[] = ['RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'];
  protected readonly logLevels = ['DEBUG', 'INFO', 'WARN', 'ERROR'] as const;
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly page = signal(0);
  protected readonly selectedRun = signal<Run | null>(null);
  protected readonly selectedStepId = signal<string | null>(null);
  protected readonly hideNotStarted = signal(false);
  protected readonly eventFilter = signal('');
  protected readonly activeLevels = signal(new Set<string>(['INFO', 'WARN', 'ERROR', 'DEBUG']));
  protected readonly lastRun = signal<Run | null>(null);
  protected readonly filtersForm = this.fb.nonNullable.group({
    workflowId: [''],
    status: ['']
  });

  protected readonly viewModel$ = combineLatest({
    workflows: this.api.listWorkflows(),
    runs: this.request$.pipe(
      switchMap((request) => {
        this.loading.set(true);
        this.error.set('');
        return this.api.listRuns(request).pipe(
          catchError(() => {
            this.error.set('Unable to load runs.');
            return of(this.emptyPage<Run>(request.page, request.size));
          }),
          finalize(() => this.loading.set(false))
        );
      })
    )
  }).pipe(
    map(({ workflows, runs }) => ({
      workflows: workflows.content,
      workflowNames: new Map(workflows.content.map((workflow) => [workflow.id, workflow.name])),
      stepLabels: this.stepLabelMap(workflows.content),
      runs
    }))
  );

  constructor() {
    interval(3000)
      .pipe(
        startWith(0),
        filter(() => this.selectedRun()?.status === 'RUNNING'),
        switchMap(() => {
          const id = this.selectedRun()?.id;
          return id ? this.api.getRun(id) : of(null);
        }),
        filter((run): run is Run => run !== null),
        tap((run) => this.selectedRun.set(run)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }

  protected readonly shortId = shortRunId;
  protected readonly groupRunSteps = stepsByStatus;
  protected readonly ganttLabels = ganttAxisLabels;

  protected formatDuration(run: Run): string {
    return formatRunDuration(run.startedAt, run.completedAt);
  }

  protected runStatusDisplayLabel(status: RunStatus): string {
    return status === 'COMPLETED' ? 'SUCCESS' : status;
  }

  protected visibleGanttBars(run: Run, stepLabels: Map<string, string>) {
    const bars = buildGanttBars(run, stepLabels);
    if (!this.hideNotStarted()) {
      return bars;
    }
    return bars.filter((bar) => bar.status !== 'PENDING');
  }

  protected filteredEvents(run: Run): RunExplorerEvent[] {
    const query = this.eventFilter().trim().toLowerCase();
    const levels = this.activeLevels();
    const stepId = this.selectedStepId();

    return buildRunExplorerEvents(run).filter((event) => {
      if (!levels.has(event.level)) {
        return false;
      }
      if (stepId && event.stepKey !== stepId) {
        return false;
      }
      if (!query) {
        return true;
      }
      const label = event.stepKey ?? '';
      return (
        label.toLowerCase().includes(query) ||
        event.eventType.toLowerCase().includes(query) ||
        event.info.toLowerCase().includes(query)
      );
    });
  }

  protected eventStepLabel(event: RunExplorerEvent, stepLabels: Map<string, string>): string {
    if (!event.stepKey) {
      return '—';
    }
    return stepLabels.get(event.stepKey) ?? event.stepKey;
  }

  protected selectEventStep(event: RunExplorerEvent): void {
    this.selectedStepId.set(event.stepKey);
  }

  protected toggleLevel(level: string): void {
    this.activeLevels.update((levels) => {
      const next = new Set(levels);
      if (next.has(level)) {
        next.delete(level);
      } else {
        next.add(level);
      }
      return next;
    });
  }

  protected clearSelectedRun(): void {
    this.selectedRun.set(null);
    this.selectedStepId.set(null);
  }

  protected applyFilters(): void {
    this.loadPage(0);
  }

  protected triggerRun(): void {
    const workflowId = this.filtersForm.controls.workflowId.value;
    if (!workflowId) {
      this.error.set('Choose a workflow before triggering a run.');
      return;
    }

    this.api.triggerRun({ workflowId, parameters: {} }).subscribe({
      next: (run) => {
        this.lastRun.set(run);
        this.selectRun(run.id);
        this.loadPage(this.page());
      },
      error: () => this.error.set('Unable to trigger run.')
    });
  }

  protected selectRun(id: string): void {
    this.api.getRun(id).subscribe({
      next: (run) => {
        this.selectedRun.set(run);
        this.selectedStepId.set(null);
        this.eventFilter.set('');
      },
      error: () => this.error.set('Unable to load run details.')
    });
  }

  protected refreshSelectedRun(): void {
    const id = this.selectedRun()?.id;
    if (!id) {
      return;
    }
    this.selectRun(id);
  }

  protected cancelSelectedRun(): void {
    const run = this.selectedRun();
    if (!run) {
      return;
    }

    this.api.cancelRun(run.id).subscribe({
      next: (updated) => {
        this.selectedRun.set(updated);
        this.lastRun.set(updated);
        this.loadPage(this.page());
      },
      error: () => this.error.set('Unable to cancel run.')
    });
  }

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
    const workflowId = this.filtersForm.controls.workflowId.value || undefined;
    const status = this.filtersForm.controls.status.value || undefined;
    this.request$.next({ page, size: 20, workflowId, status: status as RunStatus | undefined });
  }

  protected completedSteps(run: Run): number {
    return run.steps.filter((step) => step.status === 'COMPLETED').length;
  }

  private stepLabelMap(workflows: readonly Workflow[]): Map<string, string> {
    const labels = new Map<string, string>();
    for (const workflow of workflows) {
      for (const step of workflow.steps) {
        labels.set(step.id, step.name);
      }
    }
    return labels;
  }

  private emptyPage<T>(page: number, size: number): PageResponse<T> {
    return { content: [], page, size, totalElements: 0 };
  }
}

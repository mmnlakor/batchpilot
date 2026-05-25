import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { BehaviorSubject, catchError, combineLatest, finalize, map, of, switchMap } from 'rxjs';

import { BatchPilotApi } from '@core/api/batchpilot-api';
import { PageResponse, Run, RunStatus } from '@core/models/api.models';

@Component({
  selector: 'bp-runs',
  standalone: true,
  imports: [AsyncPipe, DatePipe, ReactiveFormsModule],
  template: `
    @if (viewModel$ | async; as vm) {
      <div class="page-stack">
        <div class="section-header">
          <div>
            <h2>Runs</h2>
            <p>Filter, inspect, and cancel workflow executions.</p>
          </div>
          <div class="toolbar" [formGroup]="filtersForm">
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
        </div>

        @if (error(); as message) {
          <p class="notice error-text">{{ message }}</p>
        }
        @if (lastRun(); as run) {
          <p class="notice">Run {{ run.id }} returned with status {{ run.status }}.</p>
        }

        <div class="grid-2">
          <section class="panel page-stack">
            <div class="section-header">
              <h3>Run List</h3>
              <button class="ghost-button" type="button" (click)="loadPage(page())">Refresh</button>
            </div>

            @if (loading()) {
              <p class="muted">Loading runs...</p>
            } @else if (vm.runs.content.length === 0) {
              <p class="muted">No runs match the current filters.</p>
            } @else {
              <div class="table">
                <div class="table-row header">
                  <span>Run</span>
                  <span>Workflow</span>
                  <span>Status</span>
                  <span>Started</span>
                  <span>Steps</span>
                </div>
                @for (run of vm.runs.content; track run.id) {
                  <div class="table-row">
                    <strong>{{ run.id }}</strong>
                    <span class="muted">{{ vm.workflowNames.get(run.workflowId) ?? run.workflowId }}</span>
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

          <section class="panel page-stack">
            <div class="section-header">
              <div>
                <h3>Run Detail</h3>
                <p class="muted">{{ selectedRun()?.id || 'Select a run' }}</p>
              </div>
              @if (selectedRun()?.status === 'RUNNING') {
                <button class="ghost-button" type="button" (click)="cancelSelectedRun()">Cancel run</button>
              }
            </div>

            @if (selectedRun(); as run) {
              <span class="status {{ run.status.toLowerCase() }}">{{ run.status }}</span>
              <p class="muted">Workflow: {{ vm.workflowNames.get(run.workflowId) ?? run.workflowId }}</p>
              <div class="page-stack">
                @for (step of run.steps; track step.stepId) {
                  <article class="panel">
                    <div class="section-header">
                      <strong>{{ step.stepId }}</strong>
                      <span class="status {{ step.status.toLowerCase() }}">{{ step.status }}</span>
                    </div>
                    <p class="muted">Batch execution: {{ step.batchJobExecutionId ?? 'not started' }}</p>
                    @if (step.errorMessage) {
                      <p class="notice error-text">{{ step.errorMessage }}</p>
                    }
                  </article>
                }
              </div>
            } @else {
              <p class="muted">Select a run to inspect step status and failures.</p>
            }
          </section>
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RunsComponent {
  private readonly api = inject(BatchPilotApi);
  private readonly fb = inject(FormBuilder);
  private readonly request$ = new BehaviorSubject({
    page: 0,
    size: 20,
    workflowId: undefined as string | undefined,
    status: undefined as RunStatus | undefined
  });

  protected readonly runStatuses: readonly RunStatus[] = ['RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'];
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly page = signal(0);
  protected readonly selectedRun = signal<Run | null>(null);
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
      runs
    }))
  );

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
        this.selectedRun.set(run);
        this.loadPage(this.page());
      },
      error: () => this.error.set('Unable to trigger run.')
    });
  }

  protected selectRun(id: string): void {
    this.api.getRun(id).subscribe({
      next: (run) => this.selectedRun.set(run),
      error: () => this.error.set('Unable to load run details.')
    });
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

  private emptyPage<T>(page: number, size: number): PageResponse<T> {
    return { content: [], page, size, totalElements: 0 };
  }
}

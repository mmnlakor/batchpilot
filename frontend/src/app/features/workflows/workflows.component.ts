import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, catchError, finalize, of, switchMap } from 'rxjs';

import { BatchPilotApi } from '@core/api/batchpilot-api';
import { PageResponse, Run, Workflow, WorkflowStepType, WorkflowStatus } from '@core/models/api.models';

@Component({
  selector: 'bp-workflows',
  standalone: true,
  imports: [AsyncPipe, DatePipe, ReactiveFormsModule, RouterLink],
  template: `
    <div class="page-stack">
      <div class="section-header">
        <div>
          <h2>Workflow Definitions</h2>
          <p>Create, edit, archive, and run workflow definitions.</p>
        </div>
        <div class="toolbar">
          <button class="ghost-button" type="button" (click)="resetForm()">New</button>
          <button class="primary-button" type="button" (click)="saveWorkflow()">
            {{ selectedWorkflowId() ? 'Update workflow' : 'Create workflow' }}
          </button>
        </div>
      </div>

      @if (feedback(); as message) {
        <p class="notice">{{ message }}</p>
      }
      @if (error(); as message) {
        <p class="notice error-text">{{ message }}</p>
      }
      @if (lastRun(); as run) {
        <p class="notice">Triggered run {{ run.id }}. Status: {{ run.status }}.</p>
      }

      <section class="grid-2">
        <form class="panel page-stack" [formGroup]="form">
          <h3>{{ selectedWorkflowId() ? 'Edit workflow' : 'Create workflow' }}</h3>
          <label class="field">
            <span>Name</span>
            <input formControlName="name">
          </label>
          <label class="field">
            <span>Description</span>
            <textarea formControlName="description"></textarea>
          </label>

          <div class="section-header">
            <h3>Steps</h3>
            <button class="ghost-button" type="button" (click)="addStep()">Add step</button>
          </div>
          <div class="page-stack" formArrayName="steps">
            @for (step of steps.controls; track $index) {
              <div class="panel" [formGroupName]="$index">
                <div class="section-header">
                  <h3>Step {{ $index + 1 }}</h3>
                  <button class="ghost-button" type="button" (click)="removeStep($index)">Remove</button>
                </div>
                <div class="step-grid">
                  <label class="field">
                    <span>ID</span>
                    <input formControlName="id">
                  </label>
                  <label class="field">
                    <span>Name</span>
                    <input formControlName="name">
                  </label>
                  <label class="field">
                    <span>Type</span>
                    <select formControlName="type">
                      @for (type of stepTypes; track type) {
                        <option [value]="type">{{ type }}</option>
                      }
                    </select>
                  </label>
                  <label class="field">
                    <span>Dependencies</span>
                    <input formControlName="dependsOnText" placeholder="step-a, step-b">
                  </label>
                </div>
              </div>
            }
          </div>
        </form>

        <section class="panel page-stack">
          <div class="section-header">
            <div>
              <h3>Workflow List</h3>
              <p class="muted">Page {{ page() + 1 }}</p>
            </div>
            <div class="toolbar">
              <select #statusSelect [value]="statusFilter()" (change)="setStatusFilter(statusSelect.value)">
                <option value="">All</option>
                @for (status of workflowStatuses; track status) {
                  <option [value]="status">{{ status }}</option>
                }
              </select>
              <button class="ghost-button" type="button" (click)="loadPage(page())">Refresh</button>
            </div>
          </div>

          @if (workflows$ | async; as workflows) {
            @if (loading()) {
              <p class="muted">Loading workflows...</p>
            } @else {
              @if (workflows.content.length === 0) {
                <p class="muted">No workflows found.</p>
              } @else {
                <div class="table">
                  <div class="table-row header">
                    <span>Name</span>
                    <span>Status</span>
                    <span>Version</span>
                    <span>Updated</span>
                    <span>Actions</span>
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
                      <div class="toolbar">
                        <button class="ghost-button" type="button" (click)="editWorkflow(workflow)">Edit</button>
                        <button class="ghost-button" type="button" (click)="triggerWorkflow(workflow.id)">Run</button>
                        <button class="ghost-button" type="button" (click)="archiveWorkflow(workflow.id)">Archive</button>
                        <a class="ghost-button" [routerLink]="['/workflows', workflow.id, 'designer']">Design</a>
                      </div>
                    </div>
                  }
                </div>
              }

              <div class="toolbar">
                <button class="ghost-button" type="button" (click)="previousPage()" [disabled]="page() === 0">Previous</button>
                <span class="chip">{{ workflows.totalElements }} total</span>
                <button class="ghost-button" type="button" (click)="nextPage(workflows.totalElements, workflows.size)">Next</button>
              </div>
            }
          }
        </section>
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkflowsComponent {
  private readonly api = inject(BatchPilotApi);
  private readonly fb = inject(FormBuilder);
  private readonly request$ = new BehaviorSubject({ page: 0, size: 20, status: undefined as WorkflowStatus | undefined });

  protected readonly workflowStatuses: readonly WorkflowStatus[] = ['DRAFT', 'ACTIVE', 'ARCHIVED'];
  protected readonly stepTypes: readonly WorkflowStepType[] = ['BATCH_JOB', 'TRANSFORM', 'CONDITION'];
  protected readonly selectedWorkflowId = signal<string | null>(null);
  protected readonly page = signal(0);
  protected readonly statusFilter = signal('');
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly feedback = signal('');
  protected readonly lastRun = signal<Run | null>(null);
  protected readonly workflows$ = this.request$.pipe(
    switchMap((request) => {
      this.loading.set(true);
      this.error.set('');
      return this.api.listWorkflows(request).pipe(
        catchError(() => {
          this.error.set('Unable to load workflows.');
          return of(this.emptyPage<Workflow>(request.page, request.size));
        }),
        finalize(() => this.loading.set(false))
      );
    })
  );
  protected readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    steps: this.fb.array([this.createStepForm('step-1', 'First step', 'BATCH_JOB', '')])
  });

  protected get steps(): FormArray {
    return this.form.controls.steps;
  }

  protected addStep(): void {
    this.steps.push(this.createStepForm(`step-${this.steps.length + 1}`, 'New step', 'BATCH_JOB', ''));
  }

  protected removeStep(index: number): void {
    if (this.steps.length === 1) {
      this.feedback.set('A workflow needs at least one step.');
      return;
    }
    this.steps.removeAt(index);
  }

  protected saveWorkflow(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.feedback.set('Fill in the workflow name and required step fields.');
      return;
    }

    const request = this.workflowRequest();
    const id = this.selectedWorkflowId();
    const operation = id ? this.api.updateWorkflow(id, request) : this.api.createWorkflow(request);
    operation.subscribe({
      next: (workflow) => {
        this.selectedWorkflowId.set(workflow.id);
        this.feedback.set(`${workflow.name} saved.`);
        this.loadPage(this.page());
      },
      error: () => this.error.set('Unable to save workflow.')
    });
  }

  protected editWorkflow(workflow: Workflow): void {
    this.selectedWorkflowId.set(workflow.id);
    this.form.patchValue({ name: workflow.name, description: workflow.description });
    this.steps.clear();
    workflow.steps.forEach((step) =>
      this.steps.push(this.createStepForm(step.id, step.name, step.type, step.dependsOn.join(', ')))
    );
    this.feedback.set(`Editing ${workflow.name}.`);
  }

  protected archiveWorkflow(workflowId: string): void {
    this.api.archiveWorkflow(workflowId).subscribe({
      next: () => {
        this.feedback.set('Workflow archived.');
        this.loadPage(this.page());
      },
      error: () => this.error.set('Unable to archive workflow.')
    });
  }

  protected triggerWorkflow(workflowId: string): void {
    this.api.triggerRun({ workflowId, parameters: {} }).subscribe({
      next: (run) => this.lastRun.set(run),
      error: () => this.error.set('Unable to trigger workflow run.')
    });
  }

  protected resetForm(): void {
    this.selectedWorkflowId.set(null);
    this.form.reset({ name: '', description: '' });
    this.steps.clear();
    this.steps.push(this.createStepForm('step-1', 'First step', 'BATCH_JOB', ''));
    this.feedback.set('');
  }

  protected setStatusFilter(value: string): void {
    this.statusFilter.set(value);
    this.loadPage(0);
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
    const status = this.statusFilter() || undefined;
    this.request$.next({ page, size: 20, status: status as WorkflowStatus | undefined });
  }

  private createStepForm(id: string, name: string, type: WorkflowStepType, dependsOnText: string) {
    return this.fb.nonNullable.group({
      id: [id, Validators.required],
      name: [name, Validators.required],
      type: this.fb.nonNullable.control<WorkflowStepType>(type, Validators.required),
      dependsOnText: [dependsOnText]
    });
  }

  private workflowRequest() {
    const value = this.form.getRawValue();
    return {
      name: value.name,
      description: value.description,
      steps: value.steps.map((step) => ({
        id: step.id,
        name: step.name,
        type: step.type,
        dependsOn: step.dependsOnText
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      }))
    };
  }

  private emptyPage<T>(page: number, size: number): PageResponse<T> {
    return { content: [], page, size, totalElements: 0 };
  }
}

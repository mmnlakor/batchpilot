import { ChangeDetectionStrategy, Component, Input, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { BatchPilotApi } from '@core/api/batchpilot-api';
import { Workflow, WorkflowStepType } from '@core/models/api.models';

@Component({
  selector: 'bp-workflow-designer',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="page-stack">
      <div class="section-header">
        <div>
          <h2>Workflow Designer</h2>
          <p>Create and edit workflow DAGs using the stabilized workflow contract.</p>
        </div>
        <div class="toolbar">
          <button class="ghost-button" type="button" (click)="resetForCreate()">New</button>
          <button class="ghost-button" type="button" (click)="addStep()">Add step</button>
          <button class="primary-button" type="button" (click)="submitWorkflow()">
            {{ workflowId ? 'Update workflow' : 'Create workflow' }}
          </button>
        </div>
      </div>

      @if (feedback(); as message) {
        <p class="notice">{{ message }}</p>
      }

      <div class="grid-2">
        <form class="panel page-stack" [formGroup]="form">
          <label class="field">
            <span>Name</span>
            <input formControlName="name" placeholder="Workflow name">
          </label>
          <label class="field">
            <span>Description</span>
            <textarea formControlName="description" placeholder="Describe the workflow purpose"></textarea>
          </label>

          <section class="page-stack" formArrayName="steps">
            @for (step of steps.controls; track $index) {
              <div class="panel" [formGroupName]="$index">
                <div class="section-header">
                  <h3>Step {{ $index + 1 }}</h3>
                  <button class="ghost-button" type="button" (click)="removeStep($index)">Remove</button>
                </div>
                <div class="step-grid">
                  <label class="field">
                    <span>Step ID</span>
                    <input formControlName="id" placeholder="extract-ledger">
                  </label>
                  <label class="field">
                    <span>Name</span>
                    <input formControlName="name" placeholder="Extract ledger rows">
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
                    <span>Depends on</span>
                    <input formControlName="dependsOnText" placeholder="extract-ledger, normalize">
                  </label>
                </div>
              </div>
            }
          </section>
        </form>

        <section class="panel">
          <div class="section-header">
            <div>
              <h3>Workflow Preview</h3>
              <p class="muted">{{ steps.length }} step{{ steps.length === 1 ? '' : 's' }}</p>
            </div>
            <a class="ghost-button" routerLink="/workflows">Back to workflows</a>
          </div>

          <div class="designer-canvas">
            @for (step of stepPreview(); track step.id) {
              <article class="node">
                <small>{{ step.type }}</small>
                <strong>{{ step.name || 'Untitled step' }}</strong>
                <p class="muted">{{ step.id || 'step-id' }}</p>
                @if (step.dependsOn.length) {
                  <p class="muted">After {{ step.dependsOn.join(', ') }}</p>
                }
              </article>
            }
          </div>
        </section>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkflowDesignerComponent {
  private readonly api = inject(BatchPilotApi);
  private readonly fb = inject(FormBuilder);

  @Input() set id(value: string | undefined) {
    this.workflowId = value;
    this.loadWorkflow(value);
  }

  protected workflowId?: string;
  protected readonly feedback = signal('');
  protected readonly stepTypes: readonly WorkflowStepType[] = ['BATCH_JOB', 'TRANSFORM', 'CONDITION'];
  protected readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    steps: this.fb.array([this.createStepForm('extract', 'Extract source data', 'BATCH_JOB', '')])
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

  protected resetForCreate(): void {
    this.workflowId = undefined;
    this.form.reset({ name: '', description: '' });
    this.steps.clear();
    this.steps.push(this.createStepForm('extract', 'Extract source data', 'BATCH_JOB', ''));
    this.feedback.set('');
  }

  protected submitWorkflow(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.feedback.set('Fill in the workflow name and required step fields.');
      return;
    }

    const request = this.workflowRequest();
    const operation = this.workflowId
      ? this.api.updateWorkflow(this.workflowId, request)
      : this.api.createWorkflow(request);

    operation.subscribe((workflow) => {
      this.workflowId = workflow.id;
      this.feedback.set(`${workflow.name} saved as version ${workflow.version}.`);
      this.patchWorkflow(workflow);
    });
  }

  protected stepPreview() {
    return this.workflowRequest().steps;
  }

  private loadWorkflow(id: string | undefined): void {
    if (!id) {
      return;
    }

    this.api.getWorkflow(id).subscribe((workflow) => {
      this.patchWorkflow(workflow);
      this.feedback.set(`Loaded ${workflow.name}.`);
    });
  }

  private patchWorkflow(workflow: Workflow): void {
    this.form.patchValue({
      name: workflow.name,
      description: workflow.description
    });
    this.steps.clear();
    workflow.steps.forEach((step) => {
      this.steps.push(this.createStepForm(step.id, step.name, step.type, step.dependsOn.join(', ')));
    });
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
        dependsOn: this.parseDependsOn(step.dependsOnText)
      }))
    };
  }

  private parseDependsOn(value: string): string[] {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
}

import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { BatchPilotApi } from '@core/api/batchpilot-api';

@Component({
  selector: 'bp-workflow-designer',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-stack">
      <div class="section-header">
        <div>
          <h2>Workflow Designer</h2>
          <p>Compose DAG steps without changing backend API contracts.</p>
        </div>
        <div class="toolbar">
          <button class="ghost-button" type="button" (click)="addStep()">Add step</button>
          <button class="primary-button" type="button">Save draft</button>
        </div>
      </div>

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
                <div class="toolbar">
                  <label class="field">
                    <span>Step ID</span>
                    <input formControlName="id">
                  </label>
                  <label class="field">
                    <span>Name</span>
                    <input formControlName="name">
                  </label>
                  <label class="field">
                    <span>Type</span>
                    <select formControlName="type">
                      <option value="BATCH_JOB">Batch job</option>
                      <option value="TRANSFORM">Transform</option>
                      <option value="CONDITION">Condition</option>
                    </select>
                  </label>
                </div>
              </div>
            }
          </section>
        </form>

        <section class="panel">
          <h3>Canvas</h3>
          <div class="designer-canvas">
            @for (step of steps.value; track step.id) {
              <article class="node">
                <small>{{ step.type }}</small>
                <strong>{{ step.name || 'Untitled step' }}</strong>
                <p class="muted">{{ step.id || 'step-id' }}</p>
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
  protected readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    steps: this.fb.array([
      this.fb.nonNullable.group({
        id: ['extract'],
        name: ['Extract source data'],
        type: ['BATCH_JOB' as const],
        dependsOn: [[] as string[]]
      }),
      this.fb.nonNullable.group({
        id: ['transform'],
        name: ['Transform records'],
        type: ['TRANSFORM' as const],
        dependsOn: [['extract']]
      })
    ])
  });

  protected get steps(): FormArray {
    return this.form.controls.steps;
  }

  protected addStep(): void {
    this.steps.push(
      this.fb.nonNullable.group({
        id: [`step-${this.steps.length + 1}`],
        name: ['New step'],
        type: ['BATCH_JOB' as const],
        dependsOn: [[] as string[]]
      })
    );
  }

  private loadWorkflow(id: string | undefined): void {
    if (!id) {
      return;
    }

    this.api.getWorkflow(id).subscribe((workflow) => {
      this.form.patchValue({
        name: workflow.name,
        description: workflow.description
      });
      this.steps.clear();
      workflow.steps.forEach((step) => {
        this.steps.push(
          this.fb.nonNullable.group({
            id: [step.id],
            name: [step.name],
            type: [step.type],
            dependsOn: [[...step.dependsOn]]
          })
        );
      });
    });
  }
}

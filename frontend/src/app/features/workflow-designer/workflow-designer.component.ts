import { NgClass } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  Input,
  inject,
  signal
} from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { BatchPilotApi } from '@core/api/batchpilot-api';
import { Workflow, WorkflowStepType } from '@core/models/api.models';

type EditorMode = 'workflow' | 'step';

interface NodePosition {
  readonly x: number;
  readonly y: number;
}

interface DragState {
  readonly kind: 'node' | 'pan';
  readonly index?: number;
  readonly startX: number;
  readonly startY: number;
  readonly originX: number;
  readonly originY: number;
}

@Component({
  selector: 'bp-workflow-designer',
  standalone: true,
  imports: [NgClass, ReactiveFormsModule, RouterLink],
  template: `
    <div class="page-stack designer-page">
      <div class="section-header compact">
        <p class="muted designer-hint">Drag steps on the canvas; zoom and reset with the controls on the canvas.</p>
        <div class="toolbar">
          <button class="ghost-button" type="button" (click)="openWorkflowEditor()">Workflow settings</button>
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

      <section class="panel designer-stage">
        <div class="section-header">
          <div>
            <h3>{{ form.controls.name.value || 'Untitled workflow' }}</h3>
            <p class="muted">{{ steps.length }} step{{ steps.length === 1 ? '' : 's' }} · {{ zoomPercent() }}%</p>
          </div>
          <a class="ghost-button" routerLink="/workflows">Back to workflows</a>
        </div>

        <div
          class="designer-viewport"
          (pointerdown)="onViewportPointerDown($event)"
          (wheel)="onWheel($event)"
        >
          <div class="designer-transform" [style.transform]="canvasTransform()">
            @for (step of stepPreview(); track step.id; let index = $index) {
              <article
                class="node"
                [ngClass]="{ selected: selectedStepIndex() === index }"
                [style.transform]="'translate(' + nodePosition(index).x + 'px,' + nodePosition(index).y + 'px)'"
                (pointerdown)="onNodePointerDown($event, index)"
                (click)="openStepEditor(index)"
              >
                <small>{{ step.type }}</small>
                <strong>{{ step.name || 'Untitled step' }}</strong>
                <p class="muted">{{ step.id || 'step-id' }}</p>
                @if (step.dependsOn.length) {
                  <p class="muted">After {{ step.dependsOn.join(', ') }}</p>
                }
              </article>
            } @empty {
              <p class="muted designer-empty">No steps yet. Use <strong>Add step</strong> to create the first node.</p>
            }
          </div>

          <div class="canvas-controls" (pointerdown)="$event.stopPropagation()">
            <button class="icon-button" type="button" title="Zoom in" (click)="zoomIn()">+</button>
            <button class="icon-button" type="button" title="Zoom out" (click)="zoomOut()">−</button>
            <button class="icon-button" type="button" title="Reset view" (click)="resetCanvasView()">⟲</button>
          </div>
        </div>
      </section>

      @if (drawerOpen()) {
        <button class="drawer-backdrop" type="button" aria-label="Close editor" (click)="closeDrawer()"></button>
        <aside class="drawer-panel" aria-label="Workflow editor">
          <div class="drawer-header">
            <div>
              <h3>{{ editorMode() === 'workflow' ? 'Workflow settings' : 'Edit step' }}</h3>
              <p class="muted">
                {{ editorMode() === 'workflow' ? 'Name, description, and save actions.' : 'Step ' + (selectedStepIndex()! + 1) }}
              </p>
            </div>
            <button class="ghost-button" type="button" (click)="closeDrawer()">Close</button>
          </div>

          <form class="drawer-body page-stack" [formGroup]="form">
            @if (editorMode() === 'workflow') {
              <label class="field">
                <span>Name</span>
                <input formControlName="name" placeholder="Workflow name">
              </label>
              <label class="field">
                <span>Description</span>
                <textarea formControlName="description" placeholder="Describe the workflow purpose"></textarea>
              </label>
            } @else if (selectedStepIndex() !== null) {
              <div formArrayName="steps">
                <div class="page-stack" [formGroupName]="selectedStepIndex()!">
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
                  <button class="ghost-button" type="button" (click)="removeStep(selectedStepIndex()!)">Remove step</button>
                </div>
              </div>
            }
          </form>
        </aside>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkflowDesignerComponent {
  private readonly api = inject(BatchPilotApi);
  private readonly fb = inject(FormBuilder);

  private dragState: DragState | null = null;
  private pointerMoved = false;

  @Input() set id(value: string | undefined) {
    this.workflowId = value;
    this.loadWorkflow(value);
  }

  protected workflowId?: string;
  protected readonly feedback = signal('');
  protected readonly drawerOpen = signal(false);
  protected readonly editorMode = signal<EditorMode>('workflow');
  protected readonly selectedStepIndex = signal<number | null>(null);
  protected readonly canvasScale = signal(1);
  protected readonly canvasPan = signal({ x: 40, y: 40 });
  protected readonly nodePositions = signal<Record<number, NodePosition>>({});
  protected readonly stepTypes: readonly WorkflowStepType[] = ['BATCH_JOB', 'TRANSFORM', 'CONDITION'];
  protected readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    steps: this.fb.array([this.createStepForm('extract', 'Extract source data', 'BATCH_JOB', '')])
  });

  protected get steps(): FormArray {
    return this.form.controls.steps;
  }

  @HostListener('document:pointermove', ['$event'])
  onDocumentPointerMove(event: PointerEvent): void {
    if (!this.dragState) {
      return;
    }
    event.preventDefault();
    const dx = event.clientX - this.dragState.startX;
    const dy = event.clientY - this.dragState.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      this.pointerMoved = true;
    }

    if (this.dragState.kind === 'pan') {
      this.canvasPan.set({
        x: this.dragState.originX + dx,
        y: this.dragState.originY + dy
      });
      return;
    }

    if (this.dragState.index !== undefined) {
      const index = this.dragState.index;
      this.nodePositions.update((positions) => ({
        ...positions,
        [index]: {
          x: this.dragState!.originX + dx / this.canvasScale(),
          y: this.dragState!.originY + dy / this.canvasScale()
        }
      }));
    }
  }

  @HostListener('document:pointerup')
  onDocumentPointerUp(): void {
    this.dragState = null;
    setTimeout(() => (this.pointerMoved = false), 0);
  }

  protected zoomPercent(): number {
    return Math.round(this.canvasScale() * 100);
  }

  protected canvasTransform(): string {
    const pan = this.canvasPan();
    return `translate(${pan.x}px, ${pan.y}px) scale(${this.canvasScale()})`;
  }

  protected nodePosition(index: number): NodePosition {
    return this.nodePositions()[index] ?? this.defaultPosition(index);
  }

  protected onViewportPointerDown(event: PointerEvent): void {
    if ((event.target as HTMLElement).closest('.node, .canvas-controls')) {
      return;
    }
    this.dragState = {
      kind: 'pan',
      startX: event.clientX,
      startY: event.clientY,
      originX: this.canvasPan().x,
      originY: this.canvasPan().y
    };
  }

  protected onNodePointerDown(event: PointerEvent, index: number): void {
    event.stopPropagation();
    this.pointerMoved = false;
    const position = this.nodePosition(index);
    if (!this.nodePositions()[index]) {
      this.nodePositions.update((positions) => ({ ...positions, [index]: position }));
    }
    this.dragState = {
      kind: 'node',
      index,
      startX: event.clientX,
      startY: event.clientY,
      originX: position.x,
      originY: position.y
    };
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault();
    const delta = event.deltaY > 0 ? -0.08 : 0.08;
    this.canvasScale.update((scale) => Math.min(2, Math.max(0.4, scale + delta)));
  }

  protected zoomIn(): void {
    this.canvasScale.update((scale) => Math.min(2, scale + 0.15));
  }

  protected zoomOut(): void {
    this.canvasScale.update((scale) => Math.max(0.4, scale - 0.15));
  }

  protected resetCanvasView(): void {
    this.canvasScale.set(1);
    this.canvasPan.set({ x: 40, y: 40 });
    this.layoutNodes();
  }

  protected openWorkflowEditor(): void {
    this.editorMode.set('workflow');
    this.selectedStepIndex.set(null);
    this.drawerOpen.set(true);
  }

  protected openStepEditor(index: number): void {
    if (this.pointerMoved) {
      return;
    }
    this.editorMode.set('step');
    this.selectedStepIndex.set(index);
    this.drawerOpen.set(true);
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  protected addStep(): void {
    const index = this.steps.length;
    this.steps.push(this.createStepForm(`step-${index + 1}`, 'New step', 'BATCH_JOB', ''));
    this.nodePositions.update((positions) => ({
      ...positions,
      [index]: this.defaultPosition(index)
    }));
    this.openStepEditor(index);
  }

  protected removeStep(index: number): void {
    if (this.steps.length === 1) {
      this.feedback.set('A workflow needs at least one step.');
      return;
    }
    this.steps.removeAt(index);
    this.layoutNodes();
    this.closeDrawer();
    this.feedback.set('Step removed.');
  }

  protected resetForCreate(): void {
    this.workflowId = undefined;
    this.form.reset({ name: '', description: '' });
    this.steps.clear();
    this.steps.push(this.createStepForm('extract', 'Extract source data', 'BATCH_JOB', ''));
    this.feedback.set('');
    this.closeDrawer();
    this.resetCanvasView();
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
      this.closeDrawer();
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
    this.layoutNodes();
  }

  private layoutNodes(): void {
    const positions: Record<number, NodePosition> = {};
    for (let index = 0; index < this.steps.length; index++) {
      positions[index] = this.defaultPosition(index);
    }
    this.nodePositions.set(positions);
  }

  private defaultPosition(index: number): NodePosition {
    const col = index % 3;
    const row = Math.floor(index / 3);
    return { x: 40 + col * 240, y: 40 + row * 150 };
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

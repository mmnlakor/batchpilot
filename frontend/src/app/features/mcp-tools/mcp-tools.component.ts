import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';

import { BatchPilotApi } from '@core/api/batchpilot-api';
import { InvokeMcpToolResponse, McpTool } from '@core/models/api.models';

@Component({
  selector: 'bp-mcp-tools',
  standalone: true,
  imports: [AsyncPipe, ReactiveFormsModule],
  template: `
    <div class="page-stack">
      <div class="section-header">
        <div>
          <h2>MCP Tools</h2>
          <p>Invoke internal tools through /api/v1/mcp/tools/{{ selectedTool()?.name || ':name' }}/invoke.</p>
        </div>
        <button class="primary-button" type="button" (click)="invokeSelectedTool()" [disabled]="!selectedTool()">Invoke</button>
      </div>

      @if (feedback(); as message) {
        <p class="notice">{{ message }}</p>
      }

      <div class="grid-2">
        @if (tools$ | async; as tools) {
          <section class="grid-3">
            @for (tool of tools.tools; track tool.name) {
              <article class="panel">
                <h3>{{ tool.name }}</h3>
                <p class="muted">{{ tool.description }}</p>
                <button class="ghost-button" type="button" (click)="selectTool(tool)">Select</button>
              </article>
            }
          </section>
        }

        <section class="panel page-stack" [formGroup]="form">
          <h3>{{ selectedTool()?.name || 'Select a tool' }}</h3>
          @if (selectedTool(); as tool) {
            <pre class="code-block">{{ formatJson(tool.inputSchema) }}</pre>
          }
          <label class="field">
            <span>Arguments JSON</span>
            <textarea formControlName="argumentsJson" placeholder='{"workflowId":"..."}'></textarea>
          </label>

          @if (invokeResult(); as response) {
            <div class="page-stack">
              <h3>Result</h3>
              <pre class="code-block">{{ formatJson(response.result) }}</pre>
              @if (response.error) {
                <p class="notice">{{ response.error }}</p>
              }
            </div>
          }
        </section>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class McpToolsComponent {
  private readonly api = inject(BatchPilotApi);
  private readonly fb = inject(FormBuilder);

  protected readonly tools$ = this.api.listMcpTools();
  protected readonly selectedTool = signal<McpTool | null>(null);
  protected readonly invokeResult = signal<InvokeMcpToolResponse | null>(null);
  protected readonly feedback = signal('');
  protected readonly form = this.fb.nonNullable.group({
    argumentsJson: ['{}']
  });

  protected selectTool(tool: McpTool): void {
    this.selectedTool.set(tool);
    this.invokeResult.set(null);
    this.feedback.set(`Selected ${tool.name}.`);
  }

  protected invokeSelectedTool(): void {
    const tool = this.selectedTool();
    if (!tool) {
      return;
    }

    const args = this.parseArguments(this.form.controls.argumentsJson.value);
    this.api.invokeMcpTool(tool.name, { arguments: args }).subscribe((response) => {
      this.invokeResult.set(response);
      this.feedback.set(response.error ? `${tool.name} returned an error.` : `${tool.name} invoked.`);
    });
  }

  protected formatJson(value: unknown): string {
    return JSON.stringify(value, null, 2);
  }

  private parseArguments(value: string): Record<string, unknown> {
    try {
      const parsed = JSON.parse(value || '{}') as Record<string, unknown>;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      this.feedback.set('Arguments JSON is invalid; invoking with empty arguments.');
    }
    return {};
  }
}

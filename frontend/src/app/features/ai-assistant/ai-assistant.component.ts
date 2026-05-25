import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { BatchPilotApi } from '@core/api/batchpilot-api';
import { ChatMessage, ChatToolCall } from '@core/models/api.models';

interface ChatTurn {
  readonly message: ChatMessage;
  readonly toolCalls: readonly ChatToolCall[];
}

@Component({
  selector: 'bp-ai-assistant',
  standalone: true,
  imports: [AsyncPipe, ReactiveFormsModule],
  template: `
    <div class="grid-2">
      <section class="panel page-stack">
        <div class="section-header">
          <div>
            <h2>AI Assistant</h2>
            <p>Send chat requests to /api/v1/ai/chat and inspect tool calls.</p>
          </div>
          <button class="primary-button" type="button" (click)="send()">Send</button>
        </div>

        <div class="page-stack">
          @for (turn of turns(); track $index) {
            <article class="panel">
              <span class="chip">{{ turn.message.role }}</span>
              <p>{{ turn.message.content }}</p>
              @if (turn.toolCalls.length) {
                <h3>Tool calls</h3>
                @for (toolCall of turn.toolCalls; track $index) {
                  <pre class="code-block">{{ formatJson(toolCall) }}</pre>
                }
              }
            </article>
          }
        </div>

        <form class="page-stack" [formGroup]="form">
          <label class="field">
            <span>Model</span>
            <input formControlName="model">
          </label>
          <label class="field">
            <span>Tools</span>
            <input formControlName="toolsText" placeholder="list_workflows, get_run_status">
          </label>
          <label class="field">
            <span>Prompt</span>
            <textarea formControlName="prompt" placeholder="Explain the latest failed run"></textarea>
          </label>
        </form>
      </section>

      <section class="panel">
        <h3>Tool Context</h3>
        @if (tools$ | async; as tools) {
          <div class="page-stack">
            @for (tool of tools.tools; track tool.name) {
              <article>
                <strong>{{ tool.name }}</strong>
                <p class="muted">{{ tool.description }}</p>
              </article>
            }
          </div>
        }
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AiAssistantComponent {
  private readonly api = inject(BatchPilotApi);
  private readonly fb = inject(FormBuilder);

  protected readonly form = this.fb.nonNullable.group({
    model: ['llama3', Validators.required],
    toolsText: ['list_workflows, get_run_status'],
    prompt: ['Explain the latest failed run for workflow X', Validators.required]
  });
  protected readonly turns = signal<ChatTurn[]>([
    {
      message: { role: 'assistant', content: 'I can inspect workflows, runs, datasources, and MCP tool results.' },
      toolCalls: []
    }
  ]);
  protected readonly tools$ = this.api.listMcpTools();

  protected send(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const userMessage: ChatMessage = { role: 'user', content: value.prompt.trim() };
    const messageHistory = [...this.turns().map((turn) => turn.message), userMessage];
    this.turns.update((turns) => [...turns, { message: userMessage, toolCalls: [] }]);

    this.api
      .sendChat({
        messages: messageHistory,
        model: value.model,
        tools: this.parseTools(value.toolsText)
      })
      .subscribe((response) => {
        this.turns.update((turns) => [...turns, { message: response.message, toolCalls: response.toolCalls }]);
      });
  }

  protected formatJson(value: unknown): string {
    return JSON.stringify(value, null, 2);
  }

  private parseTools(value: string): string[] {
    return value
      .split(',')
      .map((tool) => tool.trim())
      .filter(Boolean);
  }
}

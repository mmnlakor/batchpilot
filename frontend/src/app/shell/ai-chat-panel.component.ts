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
  selector: 'bp-ai-chat-panel',
  standalone: true,
  imports: [AsyncPipe, ReactiveFormsModule],
  template: `
    <button
      type="button"
      class="ai-chat-fab"
      aria-label="Open AI assistant"
      [attr.aria-expanded]="open()"
      (click)="toggle()"
    >
      <span aria-hidden="true">✦</span>
    </button>

    @if (open()) {
      <button type="button" class="ai-chat-backdrop" aria-label="Close AI assistant" (click)="close()"></button>
      <aside class="ai-chat-panel" aria-label="AI assistant">
        <header class="ai-chat-panel-header">
          <div>
            <h2>AI Assistant</h2>
            <p class="muted">Chat with Spring AI and inspect tool calls.</p>
          </div>
          <button class="ghost-button" type="button" (click)="close()">Close</button>
        </header>

        <div class="ai-chat-messages">
          @for (turn of turns(); track $index) {
            <article class="ai-chat-bubble" [class.user]="turn.message.role === 'user'">
              <span class="chip">{{ turn.message.role }}</span>
              <p>{{ turn.message.content }}</p>
              @if (turn.toolCalls.length) {
                @for (toolCall of turn.toolCalls; track $index) {
                  <pre class="code-block">{{ formatJson(toolCall) }}</pre>
                }
              }
            </article>
          }
        </div>

        <form class="ai-chat-form" [formGroup]="form" (ngSubmit)="send()">
          <label class="field">
            <span>Model</span>
            <input formControlName="model">
          </label>
          <label class="field">
            <span>Tools</span>
            <input formControlName="toolsText" placeholder="list_workflows, get_run_status">
          </label>
          <label class="field">
            <span>Message</span>
            <textarea formControlName="prompt" rows="3" placeholder="Ask about workflows or runs…"></textarea>
          </label>
          <button class="primary-button" type="submit">Send</button>
        </form>

        <details class="ai-chat-tools">
          <summary>Available MCP tools</summary>
          @if (tools$ | async; as tools) {
            <ul>
              @for (tool of tools.tools; track tool.name) {
                <li><strong>{{ tool.name }}</strong> — {{ tool.description }}</li>
              }
            </ul>
          }
        </details>
      </aside>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AiChatPanelComponent {
  private readonly api = inject(BatchPilotApi);
  private readonly fb = inject(FormBuilder);

  protected readonly open = signal(false);
  protected readonly form = this.fb.nonNullable.group({
    model: ['llama3', Validators.required],
    toolsText: ['list_workflows, get_run_status'],
    prompt: ['', Validators.required]
  });
  protected readonly turns = signal<ChatTurn[]>([
    {
      message: { role: 'assistant', content: 'Ask me about workflows, runs, datasources, or MCP tools.' },
      toolCalls: []
    }
  ]);
  protected readonly tools$ = this.api.listMcpTools();

  protected toggle(): void {
    this.open.update((value) => !value);
  }

  protected close(): void {
    this.open.set(false);
  }

  protected send(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const userMessage: ChatMessage = { role: 'user', content: value.prompt.trim() };
    const messageHistory = [...this.turns().map((turn) => turn.message), userMessage];
    this.turns.update((turns) => [...turns, { message: userMessage, toolCalls: [] }]);
    this.form.patchValue({ prompt: '' });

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

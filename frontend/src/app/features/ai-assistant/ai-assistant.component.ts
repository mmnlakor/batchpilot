import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { BatchPilotApi } from '@core/api/batchpilot-api';
import { ChatMessage } from '@core/models/api.models';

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
            <p>Ask operational questions using the contracted chat endpoint.</p>
          </div>
        </div>

        <div class="page-stack">
          @for (message of messages(); track $index) {
            <article class="panel">
              <span class="chip">{{ message.role }}</span>
              <p>{{ message.content }}</p>
            </article>
          }
        </div>

        <label class="field">
          <span>Prompt</span>
          <textarea [formControl]="prompt" placeholder="Explain the latest failed run"></textarea>
        </label>
        <button class="primary-button" type="button" (click)="send()">Send</button>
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

  protected readonly prompt = new FormControl('Explain the latest failed run for workflow X', { nonNullable: true });
  protected readonly messages = signal<ChatMessage[]>([
    { role: 'assistant', content: 'I can inspect workflows, runs, datasources, and MCP tool results.' }
  ]);
  protected readonly tools$ = this.api.listMcpTools();

  protected send(): void {
    const content = this.prompt.value.trim();
    if (!content) {
      return;
    }

    const nextMessages: ChatMessage[] = [...this.messages(), { role: 'user', content }];
    this.messages.set(nextMessages);
    this.api
      .sendChat({
        messages: nextMessages,
        model: 'llama3',
        tools: ['list_workflows', 'get_run_status']
      })
      .subscribe((response) => this.messages.update((messages) => [...messages, response.message]));
  }
}

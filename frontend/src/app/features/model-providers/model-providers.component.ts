import { ChangeDetectionStrategy, Component } from '@angular/core';

import { ModelProvider } from '@core/models/api.models';

@Component({
  selector: 'bp-model-providers',
  standalone: true,
  template: `
    <div class="page-stack">
      <div class="section-header">
        <div>
          <h2>Model Providers</h2>
          <p>Provider configuration shell for future AI backend modules.</p>
        </div>
        <button class="primary-button" type="button">Add provider</button>
      </div>

      <section class="grid-3">
        @for (provider of providers; track provider.id) {
          <article class="panel">
            <div class="section-header">
              <div>
                <h3>{{ provider.name }}</h3>
                <p class="muted">{{ provider.type }} · {{ provider.defaultModel }}</p>
              </div>
              <span class="status {{ provider.status.toLowerCase() }}">{{ provider.status }}</span>
            </div>
          </article>
        }
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ModelProvidersComponent {
  protected readonly providers: readonly ModelProvider[] = [
    { id: 'ollama', name: 'Local Ollama', type: 'OLLAMA', status: 'CONNECTED', defaultModel: 'llama3' },
    { id: 'openai', name: 'OpenAI', type: 'OPENAI', status: 'NEEDS_CONFIGURATION', defaultModel: 'gpt-4.1-mini' },
    { id: 'anthropic', name: 'Anthropic', type: 'ANTHROPIC', status: 'DISABLED', defaultModel: 'claude-sonnet' }
  ];
}

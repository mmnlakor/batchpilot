import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BehaviorSubject, switchMap } from 'rxjs';

import { BatchPilotApi } from '@core/api/batchpilot-api';
import { ModelProviderType } from '@core/models/api.models';

@Component({
  selector: 'bp-model-providers',
  standalone: true,
  imports: [AsyncPipe, DatePipe, ReactiveFormsModule],
  template: `
    <div class="page-stack">
      <div class="section-header">
        <div>
          <h2>Model Providers</h2>
          <p>Create model provider configurations used by the AI chat endpoint.</p>
        </div>
        <button class="primary-button" type="button" (click)="createProvider()">Create provider</button>
      </div>

      @if (feedback(); as message) {
        <p class="notice">{{ message }}</p>
      }

      <section class="grid-2">
        <form class="panel page-stack" [formGroup]="form">
          <h3>Provider Config</h3>
          <label class="field">
            <span>Name</span>
            <input formControlName="name">
          </label>
          <label class="field">
            <span>Provider type</span>
            <select formControlName="providerType">
              <option value="OLLAMA">Ollama</option>
              <option value="MISTRAL">Mistral</option>
              <option value="HUGGING_FACE">Hugging Face</option>
            </select>
          </label>
          <label class="field">
            <span>Model name</span>
            <input formControlName="modelName">
          </label>
          <label class="field">
            <span>Base URL</span>
            <input formControlName="baseUrl">
          </label>
          <label class="field">
            <span>Properties JSON</span>
            <textarea formControlName="propertiesJson" placeholder='{"apiKey":"..."}'></textarea>
          </label>
        </form>

        <div class="page-stack">
          @if (providers$ | async; as providers) {
            @for (provider of providers.content; track provider.id) {
              <article class="panel">
                <div class="section-header">
                  <div>
                    <h3>{{ provider.name }}</h3>
                    <p class="muted">{{ provider.providerType }} · {{ provider.modelName }}</p>
                  </div>
                  <span class="status {{ provider.active ? 'connected' : 'warning' }}">
                    {{ provider.active ? 'ACTIVE' : 'INACTIVE' }}
                  </span>
                </div>
                <p class="muted">Updated {{ provider.updatedAt | date: 'short' }}</p>
              </article>
            }
          }
        </div>
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ModelProvidersComponent {
  private readonly api = inject(BatchPilotApi);
  private readonly fb = inject(FormBuilder);
  private readonly reload$ = new BehaviorSubject<void>(undefined);

  protected readonly feedback = signal('');
  protected readonly providers$ = this.reload$.pipe(switchMap(() => this.api.listModelProviders()));
  protected readonly form = this.fb.nonNullable.group({
    name: ['Local Ollama', Validators.required],
    providerType: this.fb.nonNullable.control<ModelProviderType>('OLLAMA', Validators.required),
    modelName: ['llama3', Validators.required],
    baseUrl: ['http://localhost:11434', Validators.required],
    propertiesJson: ['{}']
  });

  protected createProvider(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.api
      .createModelProvider({
        name: this.form.controls.name.value,
        providerType: this.form.controls.providerType.value,
        modelName: this.form.controls.modelName.value,
        baseUrl: this.form.controls.baseUrl.value,
        properties: this.parsePropertiesJson(this.form.controls.propertiesJson.value)
      })
      .subscribe((provider) => {
        this.feedback.set(`${provider.name} created.`);
        this.reload$.next();
      });
  }

  private parsePropertiesJson(value: string): Record<string, unknown> {
    try {
      const parsed = JSON.parse(value || '{}') as Record<string, unknown>;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      this.feedback.set('Properties JSON is invalid; creating provider with empty properties.');
    }
    return {};
  }
}

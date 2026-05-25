import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BehaviorSubject, switchMap } from 'rxjs';

import { BatchPilotApi } from '@core/api/batchpilot-api';
import { ConnectionProperties, Datasource, DatasourceTestResult, DatasourceType } from '@core/models/api.models';

@Component({
  selector: 'bp-data-sources',
  standalone: true,
  imports: [AsyncPipe, DatePipe, ReactiveFormsModule],
  template: `
    <div class="page-stack">
      <div class="section-header">
        <div>
          <h2>Data Sources</h2>
          <p>Create, edit, deactivate, and test source connectivity.</p>
        </div>
        <div class="toolbar">
          <button class="ghost-button" type="button" (click)="resetForm()">New</button>
          <button class="primary-button" type="button" (click)="saveDatasource()">
            {{ selectedId() ? 'Update source' : 'Create source' }}
          </button>
        </div>
      </div>

      @if (feedback(); as message) {
        <p class="notice">{{ message }}</p>
      }

      @if (testResult(); as result) {
        <p class="notice">
          Test {{ result.success ? 'passed' : 'failed' }}: {{ result.message }} ({{ result.latencyMs }}ms)
        </p>
      }

      <section class="grid-2">
        <form class="panel page-stack" [formGroup]="form">
          <h3>Datasource Config</h3>
          <label class="field">
            <span>Name</span>
            <input formControlName="name">
          </label>
          <label class="field">
            <span>Type</span>
            <select formControlName="type">
              @for (type of datasourceTypes; track type) {
                <option [value]="type">{{ type }}</option>
              }
            </select>
          </label>
          <label class="field">
            <span>URL / Path</span>
            <input formControlName="url">
          </label>
          <label class="field">
            <span>Username</span>
            <input formControlName="username">
          </label>
          <label class="field">
            <span>Password / token</span>
            <input type="password" formControlName="password">
          </label>
          <label class="field">
            <span>Extra connectionProperties JSON</span>
            <textarea formControlName="propertiesJson" placeholder='{"bucket":"imports"}'></textarea>
          </label>
        </form>

        <div class="page-stack">
          @if (datasources$ | async; as datasources) {
            @for (datasource of datasources.content; track datasource.id) {
              <article class="panel">
                <div class="section-header">
                  <div>
                    <h3>{{ datasource.name }}</h3>
                    <p class="muted">{{ datasource.type }} · Updated {{ datasource.updatedAt | date: 'short' }}</p>
                  </div>
                  <span class="status {{ datasource.status.toLowerCase() }}">{{ datasource.status }}</span>
                </div>
                <pre class="code-block">{{ formatJson(datasource.connectionProperties) }}</pre>
                <div class="toolbar">
                  <button class="ghost-button" type="button" (click)="editDatasource(datasource)">Edit</button>
                  <button class="ghost-button" type="button" (click)="testDatasource(datasource.id)">Test</button>
                  <button class="ghost-button" type="button" (click)="deactivateDatasource(datasource.id)">Deactivate</button>
                </div>
              </article>
            }
          }
        </div>
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DataSourcesComponent {
  private readonly api = inject(BatchPilotApi);
  private readonly fb = inject(FormBuilder);
  private readonly reload$ = new BehaviorSubject<void>(undefined);

  protected readonly datasourceTypes: readonly DatasourceType[] = [
    'H2',
    'POSTGRESQL',
    'ORACLE',
    'MYSQL',
    'SQLSERVER',
    'REST',
    'FILE',
    'S3'
  ];
  protected readonly selectedId = signal<string | null>(null);
  protected readonly feedback = signal('');
  protected readonly testResult = signal<DatasourceTestResult | null>(null);
  protected readonly datasources$ = this.reload$.pipe(switchMap(() => this.api.listDatasources()));
  protected readonly form = this.fb.nonNullable.group({
    name: ['Core Postgres', Validators.required],
    type: this.fb.nonNullable.control<DatasourceType>('POSTGRESQL', Validators.required),
    url: ['jdbc:postgresql://localhost/batchpilot'],
    username: ['batchpilot'],
    password: [''],
    propertiesJson: ['{}']
  });

  protected saveDatasource(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const id = this.selectedId();
    const request = this.requestFromForm();
    const operation = id ? this.api.updateDatasource(id, request) : this.api.createDatasource(request);
    operation.subscribe((datasource) => {
      this.selectedId.set(datasource.id);
      this.feedback.set(`${datasource.name} saved.`);
      this.refresh();
    });
  }

  protected editDatasource(datasource: Datasource): void {
    const { url, username, password: _password, ...rest } = datasource.connectionProperties;
    this.selectedId.set(datasource.id);
    this.form.patchValue({
      name: datasource.name,
      type: datasource.type,
      url: String(url ?? ''),
      username: String(username ?? ''),
      password: '',
      propertiesJson: this.formatJson(rest)
    });
    this.feedback.set(`Editing ${datasource.name}.`);
  }

  protected resetForm(): void {
    this.selectedId.set(null);
    this.form.reset({
      name: '',
      type: 'POSTGRESQL',
      url: '',
      username: '',
      password: '',
      propertiesJson: '{}'
    });
    this.feedback.set('');
    this.testResult.set(null);
  }

  protected testDatasource(id: string): void {
    this.api.testDatasource(id).subscribe((result) => this.testResult.set(result));
  }

  protected deactivateDatasource(id: string): void {
    this.api.deactivateDatasource(id).subscribe(() => {
      this.feedback.set('Datasource deactivated.');
      this.refresh();
    });
  }

  protected formatJson(value: unknown): string {
    return JSON.stringify(value, null, 2);
  }

  private requestFromForm() {
    const value = this.form.getRawValue();
    return {
      name: value.name,
      type: value.type,
      connectionProperties: {
        ...this.parsePropertiesJson(value.propertiesJson),
        url: value.url,
        username: value.username,
        ...(value.password ? { password: value.password } : {})
      }
    };
  }

  private parsePropertiesJson(value: string): ConnectionProperties {
    try {
      const parsed = JSON.parse(value || '{}') as ConnectionProperties;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      this.feedback.set('Extra properties JSON is invalid; using the standard fields only.');
    }
    return {};
  }

  private refresh(): void {
    this.reload$.next();
  }
}

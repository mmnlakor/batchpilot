import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BehaviorSubject, combineLatest, map, switchMap } from 'rxjs';

import { BatchPilotApi } from '@core/api/batchpilot-api';
import {
  ConnectionProperties,
  Datasource,
  DatasourceStatus,
  DatasourceTestResult,
  DatasourceType
} from '@core/models/api.models';

@Component({
  selector: 'bp-data-sources',
  standalone: true,
  imports: [AsyncPipe, DatePipe, ReactiveFormsModule],
  template: `
    <div class="page-stack datasource-page">
      <div class="section-header compact">
        <p class="muted">Register connectors, test connectivity, and manage active sources.</p>
        <button class="primary-button" type="button" (click)="openCreateModal()">Create data source</button>
      </div>

      @if (feedback(); as message) {
        <p class="notice">{{ message }}</p>
      }
      @if (testResult(); as result) {
        <p class="notice">
          Test {{ result.success ? 'passed' : 'failed' }}: {{ result.message }} ({{ result.latencyMs }}ms)
        </p>
      }

      <div class="datasource-filters toolbar" [formGroup]="filtersForm">
        <input type="search" formControlName="search" placeholder="Search by name…">
        <select formControlName="type">
          <option value="">All types</option>
          @for (type of datasourceTypes; track type) {
            <option [value]="type">{{ type }}</option>
          }
        </select>
        <select formControlName="status">
          <option value="">All statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
        </select>
        <button class="ghost-button" type="button" (click)="applyFilters()">Apply</button>
      </div>

      @if (viewModel$ | async; as vm) {
        @if (vm.datasources.content.length === 0) {
          <p class="muted">No data sources match the current filters.</p>
        } @else {
          <div class="datasource-card-grid">
            @for (datasource of vm.datasources.content; track datasource.id) {
              <article class="panel datasource-card">
                <div class="datasource-card-head">
                  <div>
                    <h3>{{ datasource.name }}</h3>
                    <p class="muted">{{ datasource.type }}</p>
                  </div>
                  <span class="status {{ datasource.status.toLowerCase() }}">{{ datasource.status }}</span>
                </div>
                <p class="muted datasource-card-meta">Updated {{ datasource.updatedAt | date: 'short' }}</p>
                <p class="datasource-card-url cell-clip" [title]="connectionSummary(datasource)">
                  {{ connectionSummary(datasource) }}
                </p>
                <div class="toolbar">
                  <button class="ghost-button" type="button" (click)="openEditModal(datasource)">Edit</button>
                  <button class="ghost-button" type="button" (click)="testDatasource(datasource.id)">Test</button>
                  @if (datasource.status === 'ACTIVE') {
                    <button class="ghost-button" type="button" (click)="deactivateDatasource(datasource.id)">Deactivate</button>
                  }
                </div>
              </article>
            }
          </div>
        }

        <div class="toolbar">
          <button class="ghost-button" type="button" (click)="previousPage()" [disabled]="page() === 0">Previous</button>
          <span class="chip">Page {{ vm.datasources.page + 1 }} · {{ vm.datasources.totalElements }} total</span>
          <button class="ghost-button" type="button" (click)="nextPage(vm.datasources.totalElements, vm.datasources.size)">
            Next
          </button>
        </div>
      }

      @if (modalOpen()) {
        <button type="button" class="modal-backdrop" aria-label="Close" (click)="closeModal()"></button>
        <div class="modal-panel" role="dialog" aria-labelledby="datasource-modal-title">
          <header class="modal-header">
            <h2 id="datasource-modal-title">{{ selectedId() ? 'Edit data source' : 'Create data source' }}</h2>
            <button class="ghost-button" type="button" (click)="closeModal()">Close</button>
          </header>
          <form class="modal-body page-stack" [formGroup]="form" (ngSubmit)="saveDatasource()">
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
            <div class="toolbar">
              <button class="primary-button" type="submit">{{ selectedId() ? 'Save changes' : 'Create' }}</button>
              <button class="ghost-button" type="button" (click)="closeModal()">Cancel</button>
            </div>
          </form>
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DataSourcesComponent {
  private readonly api = inject(BatchPilotApi);
  private readonly fb = inject(FormBuilder);
  private readonly request$ = new BehaviorSubject({ page: 0, size: 100 });
  private readonly pageSize = 12;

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
  protected readonly modalOpen = signal(false);
  protected readonly feedback = signal('');
  protected readonly testResult = signal<DatasourceTestResult | null>(null);
  protected readonly page = signal(0);
  protected readonly filtersForm = this.fb.nonNullable.group({
    search: [''],
    type: [''],
    status: ['']
  });
  protected readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    type: this.fb.nonNullable.control<DatasourceType>('POSTGRESQL', Validators.required),
    url: [''],
    username: [''],
    password: [''],
    propertiesJson: ['{}']
  });

  protected readonly viewModel$ = combineLatest({
    datasources: this.request$.pipe(switchMap((request) => this.api.listDatasources(request)))
  }).pipe(
    map(({ datasources }) => {
      const search = this.filtersForm.controls.search.value.trim().toLowerCase();
      const type = this.filtersForm.controls.type.value as DatasourceType | '';
      const status = this.filtersForm.controls.status.value as DatasourceStatus | '';

      const filtered = datasources.content.filter((datasource) => {
        const matchesSearch = !search || datasource.name.toLowerCase().includes(search);
        const matchesType = !type || datasource.type === type;
        const matchesStatus = !status || datasource.status === status;
        return matchesSearch && matchesType && matchesStatus;
      });

      const page = this.page();
      const start = page * this.pageSize;
      const pageContent = filtered.slice(start, start + this.pageSize);

      return {
        datasources: {
          content: pageContent,
          page,
          size: this.pageSize,
          totalElements: filtered.length
        }
      };
    })
  );

  protected openCreateModal(): void {
    this.selectedId.set(null);
    this.form.reset({
      name: '',
      type: 'POSTGRESQL',
      url: '',
      username: '',
      password: '',
      propertiesJson: '{}'
    });
    this.modalOpen.set(true);
  }

  protected openEditModal(datasource: Datasource): void {
    const { url, username, password: _password, ...rest } = datasource.connectionProperties;
    this.selectedId.set(datasource.id);
    this.form.patchValue({
      name: datasource.name,
      type: datasource.type,
      url: String(url ?? ''),
      username: String(username ?? ''),
      password: '',
      propertiesJson: JSON.stringify(rest, null, 2)
    });
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    this.modalOpen.set(false);
    this.selectedId.set(null);
  }

  protected applyFilters(): void {
    this.loadPage(0);
  }

  protected saveDatasource(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const id = this.selectedId();
    const request = this.requestFromForm();
    const operation = id ? this.api.updateDatasource(id, request) : this.api.createDatasource(request);
    operation.subscribe((datasource) => {
      this.feedback.set(`${datasource.name} saved.`);
      this.closeModal();
      this.loadPage(this.page());
    });
  }

  protected testDatasource(id: string): void {
    this.api.testDatasource(id).subscribe({
      next: (result) => {
        this.testResult.set(result);
        this.feedback.set('');
      },
      error: (err: Error) => {
        this.testResult.set({
          success: false,
          message: err.message || 'Datasource test request failed.',
          latencyMs: 0
        });
      }
    });
  }

  protected deactivateDatasource(id: string): void {
    this.api.deactivateDatasource(id).subscribe(() => {
      this.feedback.set('Data source deactivated.');
      this.loadPage(this.page());
    });
  }

  protected connectionSummary(datasource: Datasource): string {
    const url = datasource.connectionProperties['url'];
    const bucket = datasource.connectionProperties['bucket'];
    const path = datasource.connectionProperties['path'];
    return String(url ?? bucket ?? path ?? '—');
  }

  protected previousPage(): void {
    this.loadPage(Math.max(0, this.page() - 1));
  }

  protected nextPage(totalElements: number, size: number): void {
    const next = this.page() + 1;
    if (next * size < totalElements) {
      this.loadPage(next);
    }
  }

  private loadPage(page: number): void {
    this.page.set(page);
    this.request$.next({ page: 0, size: 100 });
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
}

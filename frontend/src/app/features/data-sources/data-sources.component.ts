import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { BatchPilotApi } from '@core/api/batchpilot-api';
import { DatasourceType } from '@core/models/api.models';

@Component({
  selector: 'bp-data-sources',
  standalone: true,
  imports: [AsyncPipe, DatePipe, ReactiveFormsModule],
  template: `
    <div class="page-stack">
      <div class="section-header">
        <div>
          <h2>Data Sources</h2>
          <p>Registered source systems available to workflow steps.</p>
        </div>
        <button class="primary-button" type="button" (click)="createDatasource()">Register source</button>
      </div>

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
              <option value="H2">H2</option>
              <option value="POSTGRESQL">PostgreSQL</option>
              <option value="ORACLE">Oracle</option>
              <option value="MYSQL">MySQL</option>
              <option value="SQLSERVER">SQL Server</option>
              <option value="REST">REST</option>
              <option value="FILE">File</option>
              <option value="S3">S3</option>
            </select>
          </label>
          <label class="field">
            <span>URL</span>
            <input formControlName="url">
          </label>
          <label class="field">
            <span>Username</span>
            <input formControlName="username">
          </label>
        </form>

        <div class="page-stack">
          @if (datasources$ | async; as datasources) {
            @for (datasource of datasources.content; track datasource.id) {
              <article class="panel">
                <div class="section-header">
                  <div>
                    <h3>{{ datasource.name }}</h3>
                    <p class="muted">{{ datasource.type }}</p>
                  </div>
                  <span class="status {{ datasource.status.toLowerCase() }}">{{ datasource.status }}</span>
                </div>
                <p class="muted">Updated {{ datasource.updatedAt | date: 'short' }}</p>
                <div class="toolbar">
                  <button class="ghost-button" type="button" (click)="editDatasource(datasource.id)">Load</button>
                  <button class="ghost-button" type="button" (click)="updateDatasource(datasource.id)">Update</button>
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

  protected datasources$ = this.api.listDatasources();
  protected readonly form = this.fb.nonNullable.group({
    name: ['Core Postgres', Validators.required],
    type: this.fb.nonNullable.control<DatasourceType>('POSTGRESQL', Validators.required),
    url: ['jdbc:postgresql://localhost/batchpilot'],
    username: ['batchpilot']
  });

  protected createDatasource(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.api.createDatasource(this.requestFromForm()).subscribe(() => this.refresh());
  }

  protected editDatasource(id: string): void {
    this.api.getDatasource(id).subscribe((datasource) => {
      this.form.patchValue({
        name: datasource.name,
        type: datasource.type,
        url: String(datasource.connectionProperties['url'] ?? ''),
        username: String(datasource.connectionProperties['username'] ?? '')
      });
    });
  }

  protected updateDatasource(id: string): void {
    this.api.updateDatasource(id, this.requestFromForm()).subscribe(() => this.refresh());
  }

  protected deactivateDatasource(id: string): void {
    this.api.deactivateDatasource(id).subscribe(() => this.refresh());
  }

  private requestFromForm() {
    const value = this.form.getRawValue();
    return {
      name: value.name,
      type: value.type,
      connectionProperties: {
        url: value.url,
        username: value.username
      }
    };
  }

  private refresh(): void {
    this.datasources$ = this.api.listDatasources();
  }
}

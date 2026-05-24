import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { BatchPilotApi } from '@core/api/batchpilot-api';

@Component({
  selector: 'bp-data-sources',
  standalone: true,
  imports: [AsyncPipe, DatePipe],
  template: `
    <div class="page-stack">
      <div class="section-header">
        <div>
          <h2>Data Sources</h2>
          <p>Registered source systems available to workflow steps.</p>
        </div>
        <button class="primary-button" type="button">Register source</button>
      </div>

      @if (datasources$ | async; as datasources) {
        <section class="grid-3">
          @for (datasource of datasources.content; track datasource.id) {
            <article class="panel">
              <div class="section-header">
                <div>
                  <h3>{{ datasource.name }}</h3>
                  <p class="muted">{{ datasource.type }}</p>
                </div>
                <span class="status {{ datasource.status.toLowerCase() }}">{{ datasource.status }}</span>
              </div>
              <p class="muted">Created {{ datasource.createdAt | date: 'mediumDate' }}</p>
              <button class="ghost-button" type="button">Test connection</button>
            </article>
          }
        </section>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DataSourcesComponent {
  private readonly api = inject(BatchPilotApi);

  protected readonly datasources$ = this.api.listDatasources();
}

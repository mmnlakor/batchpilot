import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { BatchPilotApi } from '@core/api/batchpilot-api';

@Component({
  selector: 'bp-mcp-tools',
  standalone: true,
  imports: [AsyncPipe],
  template: `
    <div class="page-stack">
      <div class="section-header">
        <div>
          <h2>MCP Tools</h2>
          <p>Internal tool registry exposed through /api/v1/mcp/tools.</p>
        </div>
      </div>

      @if (tools$ | async; as tools) {
        <section class="grid-3">
          @for (tool of tools.tools; track tool.name) {
            <article class="panel">
              <h3>{{ tool.name }}</h3>
              <p class="muted">{{ tool.description }}</p>
              <button class="ghost-button" type="button">Invoke</button>
            </article>
          }
        </section>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class McpToolsComponent {
  private readonly api = inject(BatchPilotApi);

  protected readonly tools$ = this.api.listMcpTools();
}

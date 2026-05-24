import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';

@Component({
  selector: 'bp-settings',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <form class="page-stack" [formGroup]="form">
      <div class="section-header">
        <div>
          <h2>Settings</h2>
          <p>Frontend runtime preferences and API environment controls.</p>
        </div>
        <button class="primary-button" type="button">Save settings</button>
      </div>

      <section class="grid-2">
        <div class="panel page-stack">
          <h3>Runtime</h3>
          <label class="field">
            <span>API base URL</span>
            <input formControlName="apiBaseUrl">
          </label>
          <label class="field">
            <span>Theme</span>
            <select formControlName="theme">
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </select>
          </label>
        </div>

        <div class="panel page-stack">
          <h3>Workspace</h3>
          <label class="field">
            <span>Default page size</span>
            <input type="number" formControlName="pageSize">
          </label>
          <label class="field">
            <span>Run refresh interval</span>
            <select formControlName="refreshInterval">
              <option value="5000">5 seconds</option>
              <option value="15000">15 seconds</option>
              <option value="30000">30 seconds</option>
            </select>
          </label>
        </div>
      </section>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SettingsComponent {
  private readonly fb = inject(FormBuilder);

  protected readonly form = this.fb.nonNullable.group({
    apiBaseUrl: ['/api/v1'],
    theme: ['dark'],
    pageSize: [20],
    refreshInterval: [15000]
  });
}

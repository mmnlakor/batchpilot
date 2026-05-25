import { AsyncPipe, NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';

import { environment } from '@env/environment';

import { AiChatPanelComponent } from './ai-chat-panel.component';

interface NavItem {
  readonly label: string;
  readonly icon: string;
  readonly route: string;
}

@Component({
  selector: 'bp-shell',
  standalone: true,
  imports: [AiChatPanelComponent, AsyncPipe, NgClass, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="app-shell" [ngClass]="{ 'nav-open': isNavOpen() }">
      <aside class="sidebar">
        <a class="brand" routerLink="/dashboard" aria-label="BatchPilot dashboard">
          <img class="brand-logo" src="/batchpilot-logo.png" alt="" width="40" height="40" />
          <span>
            <strong>BatchPilot</strong>
            <small>Workflow control plane</small>
          </span>
        </a>

        <nav class="nav-list" aria-label="Primary navigation">
          @for (item of navItems; track item.route) {
            <a [routerLink]="item.route" routerLinkActive="active" (click)="closeNav()">
              <span class="nav-icon">{{ item.icon }}</span>
              <span>{{ item.label }}</span>
            </a>
          }
        </nav>
      </aside>

      <main class="main-panel">
        <header class="topbar">
          <button class="icon-button mobile-only" type="button" aria-label="Toggle navigation" (click)="toggleNav()">
            <span>☰</span>
          </button>

          <div>
            <p class="eyebrow">BatchPilot</p>
            <h1>{{ pageTitle$ | async }}</h1>
          </div>

          <div class="topbar-actions">
            <span class="status-pill" [ngClass]="apiModeClass">
              <span class="pulse"></span>
              {{ apiModeLabel }}
            </span>
            <button class="icon-button" type="button" aria-label="Open command palette">⌘</button>
          </div>
        </header>

        <section class="content-surface">
          <router-outlet />
        </section>
      </main>

      <bp-ai-chat-panel />
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShellComponent {
  private readonly router = inject(Router);

  protected readonly apiModeLabel = environment.useMockApi ? 'Mock API' : 'Live API';
  protected readonly apiModeClass = environment.useMockApi ? 'mock' : 'live';

  protected readonly isNavOpen = signal(false);
  protected readonly activeUrl = signal(this.router.url);
  protected readonly section = computed(() => this.activeUrl().split('/')[1] || 'dashboard');

  protected readonly navItems: readonly NavItem[] = [
    { label: 'Dashboard', icon: '⌁', route: '/dashboard' },
    { label: 'Workflows', icon: '◇', route: '/workflows' },
    { label: 'Designer', icon: '✣', route: '/designer' },
    { label: 'Runs', icon: '▶', route: '/runs' },
    { label: 'Data Sources', icon: '▣', route: '/data-sources' },
    { label: 'AI Models', icon: '◫', route: '/model-providers' },
    { label: 'MCP Tools', icon: '⌬', route: '/mcp-tools' },
    { label: 'Audit Logs', icon: '≣', route: '/audit-logs' },
    { label: 'Settings', icon: '⚙', route: '/settings' }
  ];

  protected readonly pageTitle$ = this.router.events.pipe(
    filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    startWith({ urlAfterRedirects: this.router.url } as NavigationEnd),
    map((event) => this.titleFromUrl(event.urlAfterRedirects))
  );

  protected toggleNav(): void {
    this.isNavOpen.update((value) => !value);
  }

  protected closeNav(): void {
    this.isNavOpen.set(false);
  }

  private titleFromUrl(url: string): string {
    const segment = url.split('/').filter(Boolean)[0] ?? 'dashboard';
    return (
      {
        dashboard: 'Dashboard',
        workflows: 'Workflows',
        designer: 'Workflow Designer',
        runs: 'Runs',
        'data-sources': 'Data Sources',
        'model-providers': 'AI Models',
        'mcp-tools': 'MCP Tools',
        'audit-logs': 'Audit Logs',
        settings: 'Settings'
      } satisfies Record<string, string>
    )[segment] ?? 'BatchPilot';
  }
}

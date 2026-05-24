import { Routes } from '@angular/router';

import { ShellComponent } from './shell/shell.component';

export const routes: Routes = [
  {
    path: '',
    component: ShellComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
        title: 'Dashboard | BatchPilot'
      },
      {
        path: 'workflows',
        loadComponent: () => import('./features/workflows/workflows.component').then((m) => m.WorkflowsComponent),
        title: 'Workflows | BatchPilot'
      },
      {
        path: 'workflows/:id/designer',
        loadComponent: () =>
          import('./features/workflow-designer/workflow-designer.component').then((m) => m.WorkflowDesignerComponent),
        title: 'Workflow Designer | BatchPilot'
      },
      {
        path: 'designer',
        loadComponent: () =>
          import('./features/workflow-designer/workflow-designer.component').then((m) => m.WorkflowDesignerComponent),
        title: 'Workflow Designer | BatchPilot'
      },
      {
        path: 'runs',
        loadComponent: () => import('./features/runs/runs.component').then((m) => m.RunsComponent),
        title: 'Runs | BatchPilot'
      },
      {
        path: 'data-sources',
        loadComponent: () => import('./features/data-sources/data-sources.component').then((m) => m.DataSourcesComponent),
        title: 'Data Sources | BatchPilot'
      },
      {
        path: 'ai-assistant',
        loadComponent: () => import('./features/ai-assistant/ai-assistant.component').then((m) => m.AiAssistantComponent),
        title: 'AI Assistant | BatchPilot'
      },
      {
        path: 'model-providers',
        loadComponent: () =>
          import('./features/model-providers/model-providers.component').then((m) => m.ModelProvidersComponent),
        title: 'Model Providers | BatchPilot'
      },
      {
        path: 'mcp-tools',
        loadComponent: () => import('./features/mcp-tools/mcp-tools.component').then((m) => m.McpToolsComponent),
        title: 'MCP Tools | BatchPilot'
      },
      {
        path: 'audit-logs',
        loadComponent: () => import('./features/audit-logs/audit-logs.component').then((m) => m.AuditLogsComponent),
        title: 'Audit Logs | BatchPilot'
      },
      {
        path: 'settings',
        loadComponent: () => import('./features/settings/settings.component').then((m) => m.SettingsComponent),
        title: 'Settings | BatchPilot'
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];

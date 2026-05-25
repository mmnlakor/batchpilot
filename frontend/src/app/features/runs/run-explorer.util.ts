import { Run, RunStep, RunStepStatus } from '@core/models/api.models';

export interface RunExplorerEvent {
  readonly stepKey: string | null;
  readonly eventType: string;
  readonly info: string;
  readonly timestamp: string;
  readonly level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
}

export interface GanttBar {
  readonly stepId: string;
  readonly label: string;
  readonly status: RunStepStatus;
  readonly leftPercent: number;
  readonly widthPercent: number;
}

export function buildRunExplorerEvents(run: Run): RunExplorerEvent[] {
  const events: RunExplorerEvent[] = [];
  const runStart = run.startedAt ?? new Date().toISOString();

  events.push({
    stepKey: null,
    eventType: 'ENGINE_EVENT',
    info: `Started execution of run for workflow "${run.workflowId}".`,
    timestamp: runStart,
    level: 'INFO'
  });

  for (const step of run.steps) {
    events.push(...buildStepExplorerEvents(step));
  }

  if (run.completedAt) {
    events.push({
      stepKey: null,
      eventType: run.status === 'FAILED' ? 'RUN_FAILURE' : 'RUN_SUCCESS',
      info: `Run ${run.id} finished with status ${run.status}.`,
      timestamp: run.completedAt,
      level: run.status === 'FAILED' ? 'ERROR' : 'INFO'
    });
  }

  return events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

function buildStepExplorerEvents(step: RunStep): RunExplorerEvent[] {
  const events: RunExplorerEvent[] = [];
  const started = step.startedAt ?? new Date().toISOString();

  if (step.status !== 'PENDING') {
    events.push({
      stepKey: step.stepId,
      eventType: 'STEP_START',
      info: `Starting step ${step.stepId} (${step.status}).`,
      timestamp: started,
      level: 'INFO'
    });
  }

  if (step.batchJobExecutionId != null) {
    events.push({
      stepKey: step.stepId,
      eventType: 'LOGS_CAPTURED',
      info: `Spring Batch execution #${step.batchJobExecutionId} — view stdout/stderr in batch logs.`,
      timestamp: started,
      level: 'INFO'
    });
  }

  if (step.status === 'COMPLETED' && step.completedAt) {
    events.push({
      stepKey: step.stepId,
      eventType: 'STEP_SUCCESS',
      info: `Finished execution of step "${step.stepId}" successfully.`,
      timestamp: step.completedAt,
      level: 'INFO'
    });
  }

  if (step.status === 'FAILED') {
    events.push({
      stepKey: step.stepId,
      eventType: 'STEP_FAILURE',
      info: step.errorMessage ?? `Step ${step.stepId} failed.`,
      timestamp: step.completedAt ?? started,
      level: 'ERROR'
    });
  }

  if (step.status === 'PENDING') {
    events.push({
      stepKey: step.stepId,
      eventType: 'STEP_SKIPPED',
      info: `Step ${step.stepId} has not started yet.`,
      timestamp: started,
      level: 'DEBUG'
    });
  }

  return events;
}

export function buildGanttBars(run: Run, stepLabels: Map<string, string>): GanttBar[] {
  const runStart = Date.parse(run.startedAt ?? '') || Date.now();
  const runEnd = Date.parse(run.completedAt ?? '') || Date.now();
  const totalMs = Math.max(runEnd - runStart, 1);

  return run.steps.map((step) => {
    const stepStart = Date.parse(step.startedAt ?? '') || runStart;
    const stepEnd = Date.parse(step.completedAt ?? '') || (step.status === 'RUNNING' ? Date.now() : stepStart);
    const durationMs = Math.max(stepEnd - stepStart, step.status === 'PENDING' ? 0 : 400);
    const leftPercent = ((stepStart - runStart) / totalMs) * 100;
    const widthPercent = Math.max((durationMs / totalMs) * 100, step.status === 'PENDING' ? 0 : 4);

    return {
      stepId: step.stepId,
      label: stepLabels.get(step.stepId) ?? step.stepId,
      status: step.status,
      leftPercent: Math.min(Math.max(leftPercent, 0), 98),
      widthPercent: Math.min(widthPercent, 100 - leftPercent)
    };
  });
}

export function ganttAxisLabels(run: Run): string[] {
  const runStart = Date.parse(run.startedAt ?? '') || 0;
  const runEnd = Date.parse(run.completedAt ?? '') || Date.now();
  const seconds = Math.max(Math.round((runEnd - runStart) / 1000), 15);
  const step = Math.ceil(seconds / 3);
  return [`0s`, `${step}s`, `${step * 2}s`, `${seconds}s`];
}

export function stepsByStatus(steps: readonly RunStep[]): {
  pending: RunStep[];
  running: RunStep[];
  failed: RunStep[];
  completed: RunStep[];
} {
  return {
    pending: steps.filter((s) => s.status === 'PENDING'),
    running: steps.filter((s) => s.status === 'RUNNING'),
    failed: steps.filter((s) => s.status === 'FAILED'),
    completed: steps.filter((s) => s.status === 'COMPLETED')
  };
}

export function shortRunId(id: string): string {
  return id.length > 8 ? id.slice(0, 8) : id;
}

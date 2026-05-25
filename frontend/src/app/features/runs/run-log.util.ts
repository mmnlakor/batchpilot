import { Run, RunStep } from '@core/models/api.models';

export interface RunLogLine {
  readonly timestamp: string;
  readonly level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  readonly stepId: string | null;
  readonly message: string;
}

export function buildRunLogLines(run: Run): RunLogLine[] {
  const lines: RunLogLine[] = [];
  const runStart = run.startedAt ?? new Date().toISOString();

  lines.push({
    timestamp: runStart,
    level: 'INFO',
    stepId: null,
    message: `Run ${run.id} started for workflow ${run.workflowId}.`
  });

  for (const step of run.steps) {
    lines.push(...buildStepLogLines(step));
  }

  if (run.completedAt) {
    lines.push({
      timestamp: run.completedAt,
      level: run.status === 'FAILED' ? 'ERROR' : 'INFO',
      stepId: null,
      message: `Run finished with status ${run.status}.`
    });
  } else if (run.status === 'RUNNING') {
    lines.push({
      timestamp: new Date().toISOString(),
      level: 'DEBUG',
      stepId: null,
      message: 'Run is still in progress; logs will update on refresh.'
    });
  }

  return lines.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

function buildStepLogLines(step: RunStep): RunLogLine[] {
  const lines: RunLogLine[] = [];
  const started = step.startedAt ?? new Date().toISOString();

  lines.push({
    timestamp: started,
    level: 'INFO',
    stepId: step.stepId,
    message: `Step ${step.stepId} entered ${step.status === 'PENDING' ? 'PENDING' : 'RUNNING'}.`
  });

  if (step.batchJobExecutionId != null) {
    lines.push({
      timestamp: started,
      level: 'INFO',
      stepId: step.stepId,
      message: `Spring Batch job execution id=${step.batchJobExecutionId} launched.`
    });
  }

  if (step.status === 'COMPLETED' && step.completedAt) {
    lines.push({
      timestamp: step.completedAt,
      level: 'INFO',
      stepId: step.stepId,
      message: `Step ${step.stepId} completed successfully.`
    });
  }

  if (step.status === 'FAILED') {
    lines.push({
      timestamp: step.completedAt ?? started,
      level: 'ERROR',
      stepId: step.stepId,
      message: step.errorMessage ?? `Step ${step.stepId} failed without an error message.`
    });
  }

  if (step.status === 'PENDING') {
    lines.push({
      timestamp: started,
      level: 'DEBUG',
      stepId: step.stepId,
      message: `Step ${step.stepId} is waiting to start.`
    });
  }

  if (step.status === 'RUNNING' && !step.completedAt) {
    lines.push({
      timestamp: new Date().toISOString(),
      level: 'DEBUG',
      stepId: step.stepId,
      message: `Step ${step.stepId} is executing.`
    });
  }

  return lines;
}

export function formatRunDuration(startedAt?: string, completedAt?: string): string {
  if (!startedAt) {
    return '—';
  }
  const start = Date.parse(startedAt);
  const end = completedAt ? Date.parse(completedAt) : Date.now();
  if (Number.isNaN(start) || Number.isNaN(end)) {
    return '—';
  }
  const seconds = Math.max(0, Math.round((end - start) / 1000));
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}m ${remainder}s`;
}

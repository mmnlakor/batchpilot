import { HttpErrorResponse } from '@angular/common/http';
import { throwError } from 'rxjs';

export class BatchPilotApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly details?: unknown
  ) {
    super(message);
    this.name = 'BatchPilotApiError';
  }
}

export function handleApiError(error: unknown) {
  if (error instanceof HttpErrorResponse) {
    const message = extractErrorMessage(error);
    return throwError(() => new BatchPilotApiError(message, error.status, error.error));
  }

  return throwError(() => new BatchPilotApiError('Unexpected API error', undefined, error));
}

function extractErrorMessage(error: HttpErrorResponse): string {
  if (typeof error.error === 'string' && error.error.trim()) {
    return error.error;
  }

  if (isMessagePayload(error.error)) {
    return error.error.message;
  }

  if (error.message) {
    return error.message;
  }

  return `API request failed with status ${error.status}`;
}

function isMessagePayload(value: unknown): value is { message: string } {
  return typeof value === 'object' && value !== null && 'message' in value && typeof value.message === 'string';
}

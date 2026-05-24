import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';

import { environment } from '@env/environment';

import { BatchPilotApi } from './batchpilot-api';
import { MockBatchPilotApi } from './mock-batchpilot-api.service';
import { RestBatchPilotApi } from './rest-batchpilot-api.service';

export function provideBatchPilotApi(): EnvironmentProviders {
  return makeEnvironmentProviders([
    MockBatchPilotApi,
    RestBatchPilotApi,
    {
      provide: BatchPilotApi,
      useFactory: (mockApi: MockBatchPilotApi, restApi: RestBatchPilotApi): BatchPilotApi =>
        environment.useMockApi ? mockApi : restApi,
      deps: [MockBatchPilotApi, RestBatchPilotApi]
    }
  ]);
}

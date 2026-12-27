import type { HealthLiveResponse, HealthReadyResponse } from '@myapp/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { type CheckStatus, liveHealth, readyHealth } from './health.model';
import type { HealthRepository } from './health.repository';
import { APP_VERSION, HEALTH_REPOSITORY } from './health.tokens';

@Injectable()
export class HealthService {
  constructor(
    @Inject(HEALTH_REPOSITORY) private readonly repository: HealthRepository,
    @Inject(APP_VERSION) private readonly version: string,
  ) {}

  live(): HealthLiveResponse {
    return liveHealth(this.version);
  }

  async ready(): Promise<HealthReadyResponse> {
    return readyHealth(this.version, await this.databaseStatus());
  }

  // The error is dropped on purpose: a driver error can carry connection details.
  private async databaseStatus(): Promise<CheckStatus> {
    try {
      await this.repository.ping();
      return 'ok';
    } catch {
      return 'error';
    }
  }
}

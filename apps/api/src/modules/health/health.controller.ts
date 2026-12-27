import type { HealthLiveResponse, HealthReadyResponse } from '@myapp/contracts';
import { Controller, Get, HttpStatus, Inject, Res } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import { reportFailedChecks } from '../../common/logging';
import { failedChecks } from './health.model';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(@Inject(HealthService) private readonly service: HealthService) {}

  // For restarts: never touches the database, so a database outage restarts no container. Not rate
  // limited: it is cheap, and it is what probes call.
  @SkipThrottle()
  @Get('live')
  live(): HealthLiveResponse {
    return this.service.live();
  }

  // For routing traffic. The status is set here instead of thrown, so the 503 keeps the health
  // shape and not the error one.
  @Get('ready')
  async ready(@Res({ passthrough: true }) response: Response): Promise<HealthReadyResponse> {
    const health = await this.service.ready();
    response.status(health.status === 'ok' ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE);
    if (health.status !== 'ok') reportFailedChecks(response, failedChecks(health));
    return health;
  }
}

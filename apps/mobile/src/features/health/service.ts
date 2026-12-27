import type { LiveStatus, ReadyStatus } from './model';
import type { HealthRepository } from './repository';

export interface HealthService {
  checkLive(): Promise<LiveStatus>;
  checkReady(): Promise<ReadyStatus>;
}

export function createHealthService(repository: HealthRepository): HealthService {
  return {
    checkLive: () => repository.getLive(),
    checkReady: () => repository.getReady(),
  };
}

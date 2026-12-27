import type { LiveStatus, ReadyStatus } from './model';
import type { HealthRepository } from './repository';

type FakeResult = { live: LiveStatus; ready: ReadyStatus } | { error: Error };

/** In-memory repository for tests: answers with the given statuses, or rejects with `error`. */
export function createFakeHealthRepository(result: FakeResult): HealthRepository {
  return {
    getLive: () => ('error' in result ? Promise.reject(result.error) : Promise.resolve(result.live)),
    getReady: () => ('error' in result ? Promise.reject(result.error) : Promise.resolve(result.ready)),
  };
}

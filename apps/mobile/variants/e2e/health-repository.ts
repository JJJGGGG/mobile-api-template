import { HealthUnavailableError, type ReadyStatus } from '@/features/health/model';
import type * as Real from '@/features/health/repository';
import { createFakeHealthRepository } from '@/features/health/repository.fake';
import { healthState } from './state';

export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_E2E__';

const live = { status: 'ok', version: 'e2e' } as const;
const up: ReadyStatus = { status: 'ok', version: 'e2e', checks: { database: 'ok' } };
// What a 503 from /health/ready says.
const down: ReadyStatus = { status: 'error', version: 'e2e', checks: { database: 'error' } };

const unreachable = createFakeHealthRepository({ error: new HealthUnavailableError('network') });

/** The fake of the state chosen now, so a change shows at the next check. */
function fake() {
  return createFakeHealthRepository({ live, ready: healthState() === 'ready-503' ? down : up });
}

export const createHealthRepository: typeof Real.createHealthRepository = () => ({
  getLive: () => (healthState() === 'live-error' ? unreachable : fake()).getLive(),
  getReady: () => fake().getReady(),
});

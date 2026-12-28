import { createFakeHealthRepository } from '@/features/health/repository.fake';
import type * as Real from '@/features/health/repository';

export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_DEMO__';

export const createHealthRepository: typeof Real.createHealthRepository = () =>
  createFakeHealthRepository({
    live: { status: 'ok', version: 'demo' },
    ready: { status: 'ok', version: 'demo', checks: { database: 'ok' } },
  });

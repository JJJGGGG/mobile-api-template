import { healthLiveResponseSchema, healthReadyResponseSchema } from '@myapp/contracts';
import { describe, expect, it } from 'vitest';
import { failedChecks, liveHealth, readyHealth } from './health.model';

describe('health model', () => {
  it('builds the live response', () => {
    expect(healthLiveResponseSchema.parse(liveHealth('1.0.0'))).toEqual({ status: 'ok', version: '1.0.0' });
  });

  it('names the checks that failed', () => {
    expect(failedChecks(readyHealth('1.0.0', 'ok'))).toEqual([]);
    expect(failedChecks(readyHealth('1.0.0', 'error'))).toEqual(['database']);
  });

  it.each(['ok', 'error'] as const)('gives the ready response the database status %s', (database) => {
    expect(healthReadyResponseSchema.parse(readyHealth('1.0.0', database))).toEqual({
      status: database,
      version: '1.0.0',
      checks: { database },
    });
  });
});

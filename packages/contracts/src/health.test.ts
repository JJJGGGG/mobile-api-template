import { describe, expect, it } from 'vitest';
import {
  healthLiveResponseSchema,
  healthReadyResponseSchema,
  type HealthLiveResponse,
  type HealthReadyResponse,
} from './index';

type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Expected = { status: 'ok' | 'error'; version: string; checks: { database: 'ok' | 'error' } };
// Compile-time check: if the inferred type changes, `tsc` fails here.
const typeIsExact: Equals<HealthReadyResponse, Expected> = true;
void typeIsExact;
const liveTypeIsExact: Equals<HealthLiveResponse, Omit<Expected, 'checks'>> = true;
void liveTypeIsExact;

describe('healthReadyResponseSchema', () => {
  const valid = { status: 'ok', version: '1.2.3', checks: { database: 'ok' } };

  it('accepts a healthy response', () => {
    expect(healthReadyResponseSchema.parse(valid)).toEqual(valid);
  });

  it('accepts an unhealthy response', () => {
    const down = { ...valid, status: 'error', checks: { database: 'error' } };
    expect(healthReadyResponseSchema.parse(down)).toEqual(down);
  });

  it('ignores unknown fields, at the top and inside checks', () => {
    const newer = { ...valid, uptime: 5, checks: { database: 'ok', cache: 'ok' } };
    expect(healthReadyResponseSchema.parse(newer)).toEqual(valid);
  });

  it.each([
    ['status is missing', { version: '1', checks: valid.checks }],
    ['status is an unknown value', { ...valid, status: 'degraded' }],
    ['version is missing', { status: 'ok', checks: valid.checks }],
    ['version is empty', { ...valid, version: '' }],
    ['checks is missing', { status: 'ok', version: '1' }],
    ['the database check is missing', { ...valid, checks: {} }],
    ['the database check is an unknown value', { ...valid, checks: { database: 'slow' } }],
    ['payload is null', null],
  ])('rejects a payload where %s', (_name, payload) => {
    expect(healthReadyResponseSchema.safeParse(payload).success).toBe(false);
  });
});

describe('healthLiveResponseSchema', () => {
  const valid = { status: 'ok', version: '1.2.3' };

  it('accepts a response and ignores unknown fields', () => {
    expect(healthLiveResponseSchema.parse({ ...valid, uptime: 5 })).toEqual(valid);
  });

  it.each([
    ['status is missing', { version: '1' }],
    ['status is an unknown value', { ...valid, status: 'degraded' }],
    ['version is empty', { ...valid, version: '' }],
  ])('rejects a payload where %s', (_name, payload) => {
    expect(healthLiveResponseSchema.safeParse(payload).success).toBe(false);
  });
});

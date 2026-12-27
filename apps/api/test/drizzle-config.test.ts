import { afterEach, describe, expect, it, vi } from 'vitest';
import { testEnv } from './helpers/create-test-app';

async function loadConfig(settings: Record<string, string>) {
  vi.resetModules();
  for (const [name, value] of Object.entries({ ...testEnv, ...settings })) vi.stubEnv(name, value);
  return (await import('../drizzle.config')).default;
}

describe('drizzle.config', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ['false', false],
    ['true', { rejectUnauthorized: true }],
  ])('with DB_SSL=%s connects with ssl %o', async (value, ssl) => {
    const config = await loadConfig({ DB_SSL: value });
    expect(config).toMatchObject({ dbCredentials: { host: '127.0.0.1', port: 1, database: 'none', ssl } });
  });
});

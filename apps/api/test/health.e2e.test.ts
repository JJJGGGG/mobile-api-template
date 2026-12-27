import { healthLiveResponseSchema, healthReadyResponseSchema } from '@myapp/contracts';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pkg from '../package.json';
import { createTestApp, type TestApp } from './helpers/create-test-app';

describe('health routes', () => {
  let testApp: TestApp;
  beforeAll(async () => {
    testApp = await createTestApp();
  });
  afterAll(() => testApp.app.close());

  const get = (path: string) => request(testApp.app.getHttpServer()).get(path);

  it('GET /health/live answers 200 with the package version, even without a database', async () => {
    testApp.database.reachable = false;
    const response = await get('/health/live').expect(200);
    expect(healthLiveResponseSchema.parse(response.body)).toEqual({ status: 'ok', version: pkg.version });
  });

  it('GET /health/ready answers 200 when the database is reachable', async () => {
    testApp.database.reachable = true;
    const response = await get('/health/ready').expect(200);
    expect(healthReadyResponseSchema.parse(response.body).checks.database).toBe('ok');
  });

  it('GET /health/ready answers 503 with the health shape when it is not', async () => {
    testApp.database.reachable = false;
    const response = await get('/health/ready').expect(503);
    expect(healthReadyResponseSchema.parse(response.body)).toEqual({
      status: 'error',
      version: pkg.version,
      checks: { database: 'error' },
    });
  });
});

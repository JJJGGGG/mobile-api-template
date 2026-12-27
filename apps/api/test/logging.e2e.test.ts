import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './helpers/create-test-app';

describe('request logs', () => {
  let testApp: TestApp;
  beforeAll(async () => {
    testApp = await createTestApp();
  });
  afterAll(() => testApp.app.close());

  const server = () => request(testApp.app.getHttpServer());
  const requestLines = () => testApp.logs().filter((line) => line.req);

  it('logs no header, body or query string, and only the allowlisted request fields', async () => {
    const response = await server()
      .post('/nope?token=QUERY-MARKER')
      .set('Authorization', 'Bearer AUTH-MARKER')
      .set('Cookie', 'sid=COOKIE-MARKER')
      .set('X-Custom', 'HEADER-MARKER')
      .send({ secret: 'BODY-MARKER' });
    for (const marker of ['QUERY-MARKER', 'AUTH-MARKER', 'COOKIE-MARKER', 'HEADER-MARKER', 'BODY-MARKER']) {
      expect(testApp.rawLogs()).not.toContain(marker);
    }
    const line = requestLines().at(-1);
    expect(Object.keys(line ?? {}).sort()).toEqual(['level', 'msg', 'req', 'res', 'responseTime', 'time']);
    expect(line).toMatchObject({
      req: { id: response.headers['x-request-id'], method: 'POST', path: '/nope' },
      res: { statusCode: 404 },
    });
  });

  it('ignores a request id sent by the client', async () => {
    const response = await server().get('/health/ready').set('X-Request-Id', 'forged');
    expect(response.headers['x-request-id']).toBeTruthy();
    expect(response.headers['x-request-id']).not.toBe('forged');
  });

  it('does not log a successful liveness probe', async () => {
    const before = testApp.logs().length;
    await server().get('/health/live?probe=1').expect(200);
    expect(testApp.logs()).toHaveLength(before);
  });

  it("logs readiness' 503 as one warning with the request id and the failing check", async () => {
    testApp.database.reachable = false;
    const before = testApp.logs().length;
    const response = await server().get('/health/ready').expect(503);
    testApp.database.reachable = true;

    const written = testApp.logs().slice(before);
    expect(written).toHaveLength(1);
    expect(written[0]).toMatchObject({
      level: 40,
      msg: 'health check failed',
      req: { id: response.headers['x-request-id'], path: '/health/ready' },
      res: { statusCode: 503 },
      failedChecks: ['database'],
    });
    expect(written[0]).not.toHaveProperty('err');
  });

  it('logs a failed request to the liveness path', async () => {
    await server().post('/health/live').expect(404);
    expect(requestLines().at(-1)).toMatchObject({ req: { path: '/health/live' }, res: { statusCode: 404 } });
  });
});

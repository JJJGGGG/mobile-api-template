import { errorResponseSchema, healthReadyResponseSchema } from '@myapp/contracts';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './helpers/create-test-app';

const ORIGIN = 'https://a.example';
let current: TestApp | undefined;

async function start(settings: Record<string, string> = {}): Promise<TestApp> {
  current = await createTestApp(settings);
  return current;
}

afterEach(async () => {
  await current?.app.close();
  current = undefined;
});

describe('helmet', () => {
  it('sets security headers and hides the framework', async () => {
    const { app } = await start();
    const response = await request(app.getHttpServer()).get('/health/live').expect(200);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['content-security-policy']).toBeDefined();
    expect(response.headers['strict-transport-security']).toBeDefined();
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});

function preflight(app: TestApp['app'], origin: string) {
  return request(app.getHttpServer())
    .options('/health/ready')
    .set('Origin', origin)
    .set('Access-Control-Request-Method', 'GET');
}

describe('CORS', () => {
  it('is closed when no origin is listed', async () => {
    const { app } = await start();
    const response = await request(app.getHttpServer()).get('/health/live').set('Origin', ORIGIN);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
    expect((await preflight(app, ORIGIN)).headers['access-control-allow-origin']).toBeUndefined();
  });

  it('allows the listed origin and refuses an unknown one', async () => {
    const { app } = await start({ CORS_ORIGINS: ORIGIN });
    const allowed = await preflight(app, ORIGIN);
    const refused = await preflight(app, 'https://b.example');
    expect(allowed.headers['access-control-allow-origin']).toBe(ORIGIN);
    expect(refused.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('lets the listed origin read the request id', async () => {
    const { app } = await start({ CORS_ORIGINS: ORIGIN });
    const response = await request(app.getHttpServer()).get('/health/live').set('Origin', ORIGIN);
    expect(response.headers['access-control-expose-headers']).toBe('X-Request-Id');
  });

  it('gives a preflight a new id, the header and a log line', async () => {
    const { app, logs } = await start({ CORS_ORIGINS: ORIGIN });
    const response = await preflight(app, ORIGIN).set('X-Request-Id', 'forged').expect(204);
    const id = response.headers['x-request-id'];
    expect(id).toBeTruthy();
    expect(id).not.toBe('forged');
    expect(logs()).toContainEqual(
      expect.objectContaining({ req: { id, method: 'OPTIONS', path: '/health/ready' }, res: { statusCode: 204 } }),
    );
  });
});

describe('rate limiting', () => {
  const ready = (app: TestApp['app'], forwardedFor = '10.0.0.1') =>
    request(app.getHttpServer()).get('/health/ready').set('X-Forwarded-For', forwardedFor);

  it('answers 429 with the error shape once the limit on readiness is reached', async () => {
    const { app } = await start({ THROTTLE_LIMIT: '2' });
    await ready(app).expect(200);
    await ready(app).expect(200);
    const blocked = await ready(app).expect(429);
    expect(errorResponseSchema.parse(blocked.body)).toMatchObject({ statusCode: 429, message: 'Too Many Requests' });
  });

  it('never limits liveness', async () => {
    const { app } = await start({ THROTTLE_LIMIT: '2' });
    for (let i = 0; i < 6; i += 1) await request(app.getHttpServer()).get('/health/live').expect(200);
  });

  it('ignores a spoofed X-Forwarded-For when no proxy is trusted', async () => {
    const { app } = await start({ THROTTLE_LIMIT: '1' });
    await ready(app, '10.0.0.1').expect(200);
    await ready(app, '10.0.0.2').expect(429);
  });

  it('with one trusted proxy, counts by the address the proxy saw, not the entries before it', async () => {
    const { app } = await start({ THROTTLE_LIMIT: '1', TRUST_PROXY_HOPS: '1' });
    await ready(app, '10.0.0.1, 203.0.113.7').expect(200);
    await ready(app, '10.0.0.2, 203.0.113.7').expect(429);
    await ready(app, '10.0.0.2, 203.0.113.8').expect(200);
  });

  it("keeps the health shape on readiness' 503", async () => {
    const { app, database } = await start();
    database.reachable = false;
    const response = await ready(app).expect(503);
    expect(healthReadyResponseSchema.parse(response.body).status).toBe('error');
  });
});

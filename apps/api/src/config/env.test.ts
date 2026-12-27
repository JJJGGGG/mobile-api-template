import { describe, expect, it } from 'vitest';
import { EnvError, loadDbEnv, loadEnv } from './env';

const valid = {
  NODE_ENV: 'test',
  DB_HOST: 'localhost',
  DB_NAME: 'app',
  DB_USER: 'app',
  DB_PASSWORD: 'change-me',
  DB_SSL: 'false',
};

describe('loadEnv', () => {
  it('reads the variables and fills in the default ports', () => {
    expect(loadEnv(valid)).toEqual({
      nodeEnv: 'test',
      port: 3000,
      logLevel: 'info',
      db: { host: 'localhost', port: 5432, name: 'app', user: 'app', password: 'change-me', ssl: false },
      corsOrigins: [],
      trustProxyHops: 0,
      throttle: { limit: 60, ttlMs: 60_000 },
    });
  });

  it('reads the CORS origins, the proxy hops and the throttle limits', () => {
    const settings = {
      CORS_ORIGINS: 'https://a.example, http://localhost:8081',
      TRUST_PROXY_HOPS: '2',
      THROTTLE_LIMIT: '5',
      THROTTLE_TTL_SECONDS: '10',
    };
    expect(loadEnv({ ...valid, ...settings })).toMatchObject({
      corsOrigins: ['https://a.example', 'http://localhost:8081'],
      trustProxyHops: 2,
      throttle: { limit: 5, ttlMs: 10_000 },
    });
  });

  it('turns SSL on with DB_SSL=true', () => {
    expect(loadEnv({ ...valid, DB_SSL: 'true' }).db.ssl).toBe(true);
  });

  it.each(Object.keys(valid))('refuses to load without %s and names it', (name) => {
    expect(() => loadEnv({ ...valid, [name]: undefined })).toThrow(new RegExp(name));
  });

  it.each([
    ['NODE_ENV', 'staging'],
    ['PORT', '0'],
    ['LOG_LEVEL', 'verbose'],
    ['DB_PORT', 'abc'],
    ['DB_SSL', 'yes'],
    ['DB_PASSWORD', ''],
    ['CORS_ORIGINS', '*'],
    ['CORS_ORIGINS', 'https://*.a.example'],
    ['CORS_ORIGINS', 'https://a.example/path'],
    ['CORS_ORIGINS', 'https://a.example/'],
    ['TRUST_PROXY_HOPS', 'true'],
    ['TRUST_PROXY_HOPS', '-1'],
    ['THROTTLE_LIMIT', '0'],
    ['THROTTLE_TTL_SECONDS', '0'],
  ])('refuses a wrong %s', (name, value) => {
    expect(() => loadEnv({ ...valid, [name]: value })).toThrow(EnvError);
  });

  it('never repeats a value in its message', () => {
    const value = 'value-that-must-not-show';
    expect(() => loadEnv({ ...valid, DB_SSL: value })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining(value) }),
    );
  });
});

describe('loadDbEnv', () => {
  it('needs the database variables only', () => {
    expect(loadDbEnv({ ...valid, NODE_ENV: undefined })).toEqual({ host: 'localhost', port: 5432, name: 'app', user: 'app', password: 'change-me', ssl: false });
  });

  it('names a missing variable', () => {
    expect(() => loadDbEnv({ ...valid, DB_SSL: undefined })).toThrow(/DB_SSL/);
  });
});

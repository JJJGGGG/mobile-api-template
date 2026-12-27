import { describe, expect, it } from 'vitest';
import { EnvError, loadEnv } from './env';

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

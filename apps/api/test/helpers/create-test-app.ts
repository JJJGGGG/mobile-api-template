import { Writable } from 'node:stream';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { vi } from 'vitest';
import type { FakeHealthRepository } from '../../src/modules/health/health.repository.fake';

// A valid environment that points at no database.
export const testEnv = {
  NODE_ENV: 'test',
  DB_HOST: '127.0.0.1',
  DB_PORT: '1',
  DB_NAME: 'none',
  DB_USER: 'none',
  DB_PASSWORD: 'none',
  DB_SSL: 'false',
};

export interface LogSink {
  stream: Writable;
  // Every log line written so far, parsed.
  logs: () => Record<string, unknown>[];
  rawLogs: () => string;
}

export function createLogSink(): LogSink {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk: Buffer, _encoding, done) {
      lines.push(...chunk.toString().split('\n').filter(Boolean));
      done();
    },
  });
  return {
    stream,
    logs: () => lines.map((line) => JSON.parse(line) as Record<string, unknown>),
    rawLogs: () => lines.join('\n'),
  };
}

// nestjs-pino keeps one process-wide root logger, built from the first app's options. A fresh
// module graph per app gives each test its own logger and stream.
export async function freshModules() {
  vi.resetModules();
  const [testing, app, appModule, env, logging, fake, tokens, boom] = await Promise.all([
    import('@nestjs/testing'),
    import('../../src/app'),
    import('../../src/app.module'),
    import('../../src/config/env'),
    import('../../src/common/logging'),
    import('../../src/modules/health/health.repository.fake'),
    import('../../src/modules/health/health.tokens'),
    import('../fixtures/boom.module'),
  ]);
  return { Test: testing.Test, ...app, ...appModule, ...env, ...logging, ...fake, ...tokens, ...boom };
}

export interface TestApp extends Omit<LogSink, 'stream'> {
  app: NestExpressApplication;
  database: FakeHealthRepository;
}

// The app as createApp builds it (same module and configureApp), with fakes for the repositories
// that need a database, plus the routes that fail on purpose.
export async function createTestApp(settings: Record<string, string> = {}): Promise<TestApp> {
  const modules = await freshModules();
  const config = modules.loadEnv({ ...testEnv, ...settings });
  const { stream, logs, rawLogs } = createLogSink();
  const logging = modules.createHttpLogging(config.logLevel, stream);
  const database = new modules.FakeHealthRepository();
  const moduleRef = await modules.Test.createTestingModule({
    imports: [modules.AppModule.register(config, { logging, extraModules: [modules.BoomModule] })],
  })
    .overrideProvider(modules.HEALTH_REPOSITORY)
    .useValue(database)
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ bufferLogs: true });
  modules.configureApp(app);
  await app.init();
  return { app, database, logs, rawLogs };
}

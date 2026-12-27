import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { loadEnv } from '../../src/config/env';
import { FakeHealthRepository } from '../../src/modules/health/health.repository.fake';
import { HEALTH_REPOSITORY } from '../../src/modules/health/health.tokens';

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

export interface TestApp {
  app: NestExpressApplication;
  database: FakeHealthRepository;
}

// The real app, with the repositories that need a database replaced by fakes.
export async function createTestApp(): Promise<TestApp> {
  const database = new FakeHealthRepository();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule.register(loadEnv(testEnv))] })
    .overrideProvider(HEALTH_REPOSITORY)
    .useValue(database)
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  await app.init();
  return { app, database };
}

import { Inject, Logger, Module, type OnApplicationShutdown } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/env';
import { createDbClient, type DbClient } from './client';
import { DB, DB_CLIENT } from './tokens';

// Only the error's name is logged: a pg error message can carry connection details or row values.
export function logClientError(error: Error): void {
  new Logger('Db').error(`Database client error: ${error.name}`);
}

@Module({
  providers: [
    {
      provide: DB_CLIENT,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => createDbClient(config.db, logClientError),
    },
    { provide: DB, inject: [DB_CLIENT], useFactory: (client: DbClient) => client.db },
  ],
  exports: [DB],
})
export class DbModule implements OnApplicationShutdown {
  constructor(@Inject(DB_CLIENT) private readonly client: DbClient) {}

  async onApplicationShutdown(): Promise<void> {
    await this.client.close();
  }
}

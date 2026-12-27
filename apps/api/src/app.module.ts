import { type DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import type { Options } from 'pino-http';
import { AllExceptionsFilter } from './common/all-exceptions.filter';
import { HTTP_LOGGING } from './common/logging';
import { ConfigModule } from './config/config.module';
import type { AppConfig } from './config/env';
import { HealthModule } from './modules/health';

export interface AppOptions {
  logging: Options;
  // Tests add routes that fail on purpose.
  extraModules?: NonNullable<DynamicModule['imports']>;
}

@Module({})
export class AppModule {
  static register(config: AppConfig, { logging, extraModules = [] }: AppOptions): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ConfigModule.forRoot(config),
        // configureApp mounts pino-http itself; this only ties Nest's Logger to the request's.
        LoggerModule.forRoot({ pinoHttp: logging, useExisting: true }),
        HealthModule,
        ...extraModules,
      ],
      providers: [
        { provide: HTTP_LOGGING, useValue: logging },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
      ],
    };
  }
}

import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { Logger, PinoLogger } from 'nestjs-pino';
import type { DestinationStream } from 'pino';
import { type Options, pinoHttp } from 'pino-http';
import { AppModule, type AppOptions } from './app.module';
import { createHttpLogging, HTTP_LOGGING, REQUEST_ID_HEADER } from './common/logging';
import { APP_CONFIG, type AppConfig } from './config/env';

// HTTP setup shared by createApp and the tests. It must run before the app is initialised, so that
// the request logger runs ahead of Nest's body parser and every request gets its id.
export function configureApp(app: NestExpressApplication): void {
  const { trustProxyHops, corsOrigins } = app.get<AppConfig>(APP_CONFIG);
  app.use(pinoHttp(app.get<Options>(HTTP_LOGGING)));
  app.useLogger(app.get(Logger));
  // A number of hops, never `true`, so a client can't pick its own address.
  app.set('trust proxy', trustProxyHops);
  app.use(helmet());
  // Closed unless origins are listed. Browsers may read the request id, to quote it to support.
  app.enableCors({ origin: corsOrigins.length > 0 ? corsOrigins : false, exposedHeaders: [REQUEST_ID_HEADER] });
}

export interface CreateAppOptions extends Pick<AppOptions, 'extraModules'> {
  // Tests read the logs from here.
  logStream?: DestinationStream;
}

export async function createApp(config: AppConfig, options: CreateAppOptions = {}): Promise<NestExpressApplication> {
  const logging = createHttpLogging(config.logLevel, options.logStream);
  const params = { pinoHttp: logging };
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.register(config, { logging, extraModules: options.extraModules }),
    // Errors raised while Nest builds the app are logged through this logger, then thrown to the caller.
    { logger: new Logger(new PinoLogger(params), params), abortOnError: false },
  );
  configureApp(app);
  return app;
}

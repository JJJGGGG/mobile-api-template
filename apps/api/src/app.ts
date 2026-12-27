import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import type { AppConfig } from './config/env';

export function createApp(config: AppConfig): Promise<NestExpressApplication> {
  return NestFactory.create<NestExpressApplication>(AppModule.register(config));
}

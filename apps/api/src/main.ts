import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app/app.module';
import { getVersionConfig } from './core/config/version.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();
  app.enableVersioning(getVersionConfig());
  app.setGlobalPrefix(process.env.API_PREFIX);

  await app.listen(process.env.API_PORT);
  Logger.log(`🚀 Application is running on: http://localhost:${process.env.API_PORT}/${process.env.API_PREFIX}/v${process.env.API_VERSION}`);
}

bootstrap();

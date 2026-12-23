import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app/app.module';
import { getDocsPath, setupApp } from './core';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  setupApp(app);

  await app.listen(process.env.API_PORT);
  Logger.log(`🚀 Application is running on: http://localhost:${process.env.API_PORT}/${process.env.API_PREFIX}/v${process.env.API_VERSION}`);
  Logger.log(`📖 Documentation is available on: http://localhost:${process.env.API_PORT}${getDocsPath()}`);
}

bootstrap();

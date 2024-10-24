import { Module } from '@nestjs/common';

import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { getEnvConfig } from '../core/config/env.config';
import { getThrottlerConfig, throttlerProvider } from '../core/config/throttler.config';

@Module({
  imports: [
    ConfigModule.forRoot(getEnvConfig()),
    ThrottlerModule.forRoot(getThrottlerConfig())
  ],
  controllers: [AppController],
  providers: [
    AppService,
    throttlerProvider
  ],
})
export class AppModule { }

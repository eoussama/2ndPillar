import { Module } from '@nestjs/common';

import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { getEnvConfig, getThrottlerConfig, throttlerProvider } from '../core';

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

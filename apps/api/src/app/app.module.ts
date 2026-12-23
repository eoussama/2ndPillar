import { Module } from '@nestjs/common';

import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { CalendarModule, DateModule, TimingsModule } from '../modules';
import {
  exceptionsProvider,
  getEnvConfig,
  getThrottlerConfig,
  responseProvider,
  throttlerProvider,
  validationProvider
} from '../core';

@Module({
  imports: [
    ConfigModule.forRoot(getEnvConfig()),
    ThrottlerModule.forRoot(getThrottlerConfig()),
    DateModule,
    CalendarModule,
    TimingsModule
  ],
  controllers: [AppController],
  providers: [
    AppService,
    throttlerProvider,
    validationProvider,
    responseProvider,
    exceptionsProvider
  ],
})
export class AppModule { }

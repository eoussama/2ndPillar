import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import {
  exceptionsProvider,
  getEnvConfig,
  getThrottlerConfig,
  responseProvider,
  throttlerProvider,
  validationProvider,
} from "../core";
import {
  CacheModule,
  CalendarModule,
  DateModule,
  HealthModule,
  IcalModule,
  QiblaModule,
  REDIS,
  TimingsModule,
} from "../modules";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";



@Module({
  imports: [
    ConfigModule.forRoot(getEnvConfig()),
    CacheModule,
    ThrottlerModule.forRootAsync({ inject: [REDIS], useFactory: getThrottlerConfig }),
    DateModule,
    CalendarModule,
    TimingsModule,
    IcalModule,
    QiblaModule,
    HealthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    throttlerProvider,
    validationProvider,
    responseProvider,
    exceptionsProvider,
  ],
})
export class AppModule { }

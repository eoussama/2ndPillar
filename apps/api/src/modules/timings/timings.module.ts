import { Module } from "@nestjs/common";

import { DateModule } from "../date";
import { HabousModule } from "../habous";

import { TimingsController } from "./timings.controller";
import { TimingsService } from "./timings.service";



@Module({
  imports: [DateModule, HabousModule],
  controllers: [TimingsController],
  providers: [TimingsService],
  exports: [TimingsService],
})
export class TimingsModule { }

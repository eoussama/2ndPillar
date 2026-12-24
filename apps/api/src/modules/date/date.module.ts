import { Module } from "@nestjs/common";

import { HabousModule } from "../habous";

import { DateController } from "./date.controller";
import { DateService } from "./date.service";



@Module({
  imports: [HabousModule],
  controllers: [DateController],
  providers: [DateService],
  exports: [DateService],
})
export class DateModule { }

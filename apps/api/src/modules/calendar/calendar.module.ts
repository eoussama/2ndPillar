import { Module } from "@nestjs/common";

import { DateModule } from "../date";

import { CalendarController } from "./calendar.controller";
import { CalendarService } from "./calendar.service";



@Module({
  imports: [DateModule],
  controllers: [CalendarController],
  providers: [CalendarService],
})
export class CalendarModule { }

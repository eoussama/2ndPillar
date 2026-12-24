import { Module } from "@nestjs/common";
import { DateModule } from "../date";
import { TimingsModule } from "../timings";
import { IcalController } from "./ical.controller";
import { IcalService } from "./ical.service";



@Module({
  imports: [DateModule, TimingsModule],
  controllers: [IcalController],
  providers: [IcalService],
})
export class IcalModule { }

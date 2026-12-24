import { Module } from "@nestjs/common";
import { HabousModule } from "../habous";
import { HistoryModule } from "../history";
import { HealthController } from "./health.controller";



@Module({
  imports: [HabousModule, HistoryModule],
  controllers: [HealthController],
})
export class HealthModule { }

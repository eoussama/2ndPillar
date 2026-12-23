import { Module } from "@nestjs/common";
import { HabousModule } from "../habous";
import { HealthController } from "./health.controller";



@Module({
  imports: [HabousModule],
  controllers: [HealthController],
})
export class HealthModule { }

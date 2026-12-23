import { Module } from "@nestjs/common";
import { TimingsModule } from "../timings";
import { QiblaController } from "./qibla.controller";
import { QiblaService } from "./qibla.service";



@Module({
  imports: [TimingsModule],
  controllers: [QiblaController],
  providers: [QiblaService],
})
export class QiblaModule { }

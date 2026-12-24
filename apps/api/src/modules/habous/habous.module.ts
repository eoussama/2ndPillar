import { Module } from "@nestjs/common";

import { HistoryModule } from "../history";
import { HabousService } from "./habous.service";



@Module({
  imports: [HistoryModule],
  providers: [HabousService],
  exports: [HabousService],
})
export class HabousModule { }

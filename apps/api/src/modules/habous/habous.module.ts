import { Module } from "@nestjs/common";

import { HabousService } from "./habous.service";



@Module({
  providers: [HabousService],
  exports: [HabousService],
})
export class HabousModule { }

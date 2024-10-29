import { Controller, Get } from '@nestjs/common';

import { AppService } from './app.service';

@Controller()
export class AppController {

  //#region Constructor

  constructor(private readonly appService: AppService) { }

  //#endregion

  //#region Routes

  @Get()
  async index() {
    return this.appService.index();
  }

  //#endregion
}

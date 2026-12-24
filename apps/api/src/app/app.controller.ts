import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";

import { ApiFailure, ApiResult, CacheFor, IndexDto } from "../core";

import { AppService } from "./app.service";



@ApiTags("General")
@Controller()
export class AppController {
  // #region Constructor

  constructor(private readonly appService: AppService) { }

  // #endregion

  // #region Routes

  @Get()
  @CacheFor(3600)
  @ApiOperation({
    summary: "Get the index",
    description: "Gets the name, the description, the version and the home of the API.",
  })
  @ApiResult(IndexDto)
  @ApiFailure()
  async index() {
    return this.appService.index();
  }

  // #endregion
}

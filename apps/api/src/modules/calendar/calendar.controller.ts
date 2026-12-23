import { Controller, Get, HttpStatus, Param } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";

import { ApiFailure, ApiResult, CacheFor } from "../../core";

import { CalendarService } from "./calendar.service";
import { CalendarMonthDto, CalendarMonthParamsDto, CalendarYearDto, CalendarYearParamsDto } from "./dto";



@ApiTags("Calendar")
@Controller("calendar")
export class CalendarController {
  // #region Constructor

  constructor(private readonly calendarService: CalendarService) { }

  // #endregion

  // #region Routes

  @Get()
  @CacheFor(60)
  @ApiOperation({
    summary: "Get the current month",
    description: "Gets the current month of the Islamic calendar, with every one of its days and its notable dates.",
  })
  @ApiResult(CalendarMonthDto)
  @ApiFailure()
  async index() {
    return this.calendarService.getMonth();
  }

  @Get(":year")
  @CacheFor(3600)
  @ApiOperation({
    summary: "Get a year",
    description: "Gets the months of a Hijri year, with their Gregorian start and end.",
  })
  @ApiResult(CalendarYearDto)
  @ApiFailure(HttpStatus.BAD_REQUEST)
  async year(@Param() params: CalendarYearParamsDto) {
    return this.calendarService.getYear(params.year);
  }

  @Get(":year/:month")
  @CacheFor(60)
  @ApiOperation({
    summary: "Get a month",
    description: "Gets a month of the Islamic calendar, with every one of its days and its notable dates.",
  })
  @ApiResult(CalendarMonthDto)
  @ApiFailure(HttpStatus.BAD_REQUEST)
  async month(@Param() params: CalendarMonthParamsDto) {
    return this.calendarService.getMonth(params.year, params.month);
  }

  // #endregion
}

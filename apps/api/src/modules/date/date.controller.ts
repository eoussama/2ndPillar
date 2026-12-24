import { Controller, Get, HttpStatus, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";

import { ApiFailure, ApiResult, CacheFor, TarikhDto } from "../../core";

import { DateService } from "./date.service";
import { ConvertQueryDto, DateQueryDto, EventDto, EventsQueryDto } from "./dto";



@ApiTags("Date")
@Controller("date")
export class DateController {
  // #region Constructor

  constructor(private readonly dateService: DateService) { }

  // #endregion

  // #region Routes

  @Get()
  @CacheFor(60)
  @ApiOperation({
    summary: "Get a date",
    description: "Gets the Hijri and Gregorian date of the current date in Morocco, or of a target Gregorian date.",
  })
  @ApiResult(TarikhDto)
  @ApiFailure(HttpStatus.BAD_REQUEST)
  async index(@Query() query: DateQueryDto) {
    return this.dateService.getDate(query.date);
  }

  @Get("convert")
  @CacheFor(3600)
  @ApiOperation({
    summary: "Convert a date",
    description: "Converts a date from the Gregorian calendar to the Hijri one, or the other way around.",
  })
  @ApiResult(TarikhDto)
  @ApiFailure(HttpStatus.BAD_REQUEST)
  async convert(@Query() query: ConvertQueryDto) {
    return this.dateService.convert(query.date, query.from);
  }

  @Get("events")
  @CacheFor(60)
  @ApiOperation({
    summary: "List the notable dates",
    description: "Lists the notable dates of a Hijri year along with the number of days left until each of them.",
  })
  @ApiResult(EventDto, { isArray: true })
  @ApiFailure(HttpStatus.BAD_REQUEST)
  async events(@Query() query: EventsQueryDto) {
    return this.dateService.getEvents(query.year);
  }

  // #endregion
}

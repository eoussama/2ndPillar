import { Controller, Get, HttpStatus, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { ApiFailure, ApiResult, CacheFor } from "../../core";
import {
  CitiesQueryDto,
  CityDistanceDto,
  CityQueryDto,
  DayTimingsDto,
  NextPrayerDto,
  TimingMonthDto,
  TimingsMonthQueryDto,
  TimingsQueryDto,
  TimingTableDto,
} from "./dto";
import { TimingsService } from "./timings.service";



@ApiTags("Timings")
@Controller("timings")
export class TimingsController {
  // #region Constructor

  constructor(private readonly timingsService: TimingsService) { }

  // #endregion

  // #region Routes

  @Get()
  @CacheFor(60)
  @ApiOperation({
    summary: "Get the prayer times of a day",
    description: "Gets the prayer times of a city for the current date in Morocco, or for a target Gregorian date.",
  })
  @ApiResult(DayTimingsDto)
  @ApiFailure(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.BAD_GATEWAY)
  async index(@Query() query: TimingsQueryDto) {
    return this.timingsService.getDay(query.city, query.date);
  }

  @Get("next")
  @CacheFor(0)
  @ApiOperation({
    summary: "Get the next prayer",
    description: "Gets the next prayer of a city along with the time left until then.",
  })
  @ApiResult(NextPrayerDto)
  @ApiFailure(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.BAD_GATEWAY)
  async next(@Query() query: CityQueryDto) {
    return this.timingsService.getNext(query.city);
  }

  @Get("month")
  // Not for longer, as the current month is the default one.
  @CacheFor(60)
  @ApiOperation({
    summary: "Get the prayer times of a month",
    description: "Gets the timing table of a city for a whole Gregorian month, the current one by default. Months are kept for good, even once they are not published anymore.",
  })
  @ApiResult(TimingTableDto)
  @ApiFailure(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.BAD_GATEWAY)
  async month(@Query() query: TimingsMonthQueryDto) {
    return this.timingsService.getMonth(query.city, query.year, query.month);
  }

  @Get("months")
  @CacheFor(3600)
  @ApiOperation({
    summary: "List the months",
    description: "Lists the Gregorian months there are prayer times for, from the oldest to the latest.",
  })
  @ApiResult(TimingMonthDto, { isArray: true })
  months() {
    return this.timingsService.getMonths();
  }

  @Get("cities")
  @CacheFor(3600)
  @ApiOperation({
    summary: "List the cities",
    description: "Lists the cities prayer times are published for. They can be searched by name, in any language, and sorted by distance.",
  })
  @ApiResult(CityDistanceDto, { isArray: true })
  @ApiFailure(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.BAD_GATEWAY)
  async cities(@Query() query: CitiesQueryDto) {
    return this.timingsService.getCities(query.q, query.near);
  }

  // #endregion
}

import { Controller, Get, Header, HttpStatus, Query } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ApiFailure, ApiResult, CacheFor, Raw } from "../../core";
import {
  CitiesQueryDto,
  CityDistanceDto,
  CityQueryDto,
  DayTimingsDto,
  NextPrayerDto,
  SEPARATORS,
  TimingMonthDto,
  TimingRangeDto,
  TimingsFileQueryDto,
  TimingsMonthQueryDto,
  TimingsQueryDto,
  TimingsRangeQueryDto,
  TimingTableDto,
} from "./dto";
import { toCsv } from "./timings.file";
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

  @Get("range")
  @CacheFor(60)
  @ApiOperation({
    summary: "Get the prayer times of several days",
    description: "Gets the prayer times of a city from a Gregorian date to another, the coming week by default. The days that are not published are left out: each of the others comes with its date.",
  })
  @ApiResult(TimingRangeDto)
  @ApiFailure(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.BAD_GATEWAY)
  async range(@Query() query: TimingsRangeQueryDto) {
    return this.timingsService.getRange(query.city, query.from, query.to);
  }

  @Get("range.csv")
  @Raw()
  @CacheFor(60)
  @Header("Content-Type", "text/csv; charset=utf-8")
  @Header("Content-Disposition", "attachment; filename=\"prayer-times.csv\"")
  @ApiOperation({
    summary: "Get the prayer times of several days as a file",
    description: "Gets the same days as a CSV file, for Excel, LibreOffice and Google Sheets to open.",
  })
  // Failures are still sent as JSON.
  @ApiOkResponse({
    description: "The file: a line for the names of the columns, then one for each day.",
    content: { "text/csv": { schema: { type: "string", example: "Date,Day,Hijri date,Fajr,Sunrise,Dhuhr,Asr,Maghrib,Isha,Time zone\r\n2026-12-23,Wednesday,1448-07-13,06:55,08:24,13:29,16:00,18:25,19:44,GMT+1\r\n" } } },
  })
  @ApiFailure(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.BAD_GATEWAY)
  async file(@Query() query: TimingsFileQueryDto) {
    return toCsv(await this.timingsService.getRange(query.city, query.from, query.to), query.lang, SEPARATORS[query.separator]);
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

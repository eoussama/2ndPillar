import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ApiFailure, ApiResult } from '../../core';

import { TimingsService } from './timings.service';
import { CityDto, DayTimingsDto, TimingTableDto, TimingsMonthQueryDto, TimingsQueryDto } from './dto';

@ApiTags('Timings')
@Controller('timings')
export class TimingsController {

  //#region Constructor

  constructor(private readonly timingsService: TimingsService) { }

  //#endregion

  //#region Routes

  @Get()
  @ApiOperation({
    summary: 'Get the prayer times of a day',
    description: 'Gets the prayer times of a city for the current date in Morocco, or for a target Gregorian date.'
  })
  @ApiResult(DayTimingsDto)
  @ApiFailure(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.BAD_GATEWAY)
  async index(@Query() query: TimingsQueryDto) {
    return this.timingsService.getDay(query.city, query.date);
  }

  @Get('month')
  @ApiOperation({
    summary: 'Get the prayer times of a month',
    description: 'Gets the timing table of a city for a whole Gregorian month, the current one by default.'
  })
  @ApiResult(TimingTableDto)
  @ApiFailure(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.BAD_GATEWAY)
  async month(@Query() query: TimingsMonthQueryDto) {
    return this.timingsService.getMonth(query.city, query.year, query.month);
  }

  @Get('cities')
  @ApiOperation({
    summary: 'List the cities',
    description: 'Lists the cities prayer times are published for.'
  })
  @ApiResult(CityDto, { isArray: true })
  @ApiFailure(HttpStatus.NOT_FOUND, HttpStatus.BAD_GATEWAY)
  async cities() {
    return this.timingsService.getCities();
  }

  //#endregion
}

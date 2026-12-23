import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

import { HIJRI_MAX_YEAR, HIJRI_MIN_YEAR } from '@eoussama/core';

export class CalendarYearParamsDto {

  @ApiProperty({ description: 'Hijri year.', minimum: HIJRI_MIN_YEAR, maximum: HIJRI_MAX_YEAR, example: 1448 })
  @Type(() => Number)
  @IsInt()
  @Min(HIJRI_MIN_YEAR)
  @Max(HIJRI_MAX_YEAR)
  year: number;
}

export class CalendarMonthParamsDto extends CalendarYearParamsDto {

  @ApiProperty({ description: 'Hijri month, starting from 1.', minimum: 1, maximum: 12, example: 7 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month: number;
}

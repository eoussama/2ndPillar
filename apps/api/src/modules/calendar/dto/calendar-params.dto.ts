import { HIJRI_MAX_YEAR, HIJRI_MIN_YEAR } from "@2ndpillar/core";
import { ApiProperty } from "@nestjs/swagger";

import { IsInt, Max, Min } from "class-validator";
import { ToNumber } from "../../../core";



export class CalendarYearParamsDto {
  @ApiProperty({ description: "Hijri year.", minimum: HIJRI_MIN_YEAR, maximum: HIJRI_MAX_YEAR, example: 1448 })
  @ToNumber()
  @IsInt()
  @Min(HIJRI_MIN_YEAR)
  @Max(HIJRI_MAX_YEAR)
  year: number;
}

export class CalendarMonthParamsDto extends CalendarYearParamsDto {
  @ApiProperty({ description: "Hijri month, starting from 1.", minimum: 1, maximum: 12, example: 7 })
  @ToNumber()
  @IsInt()
  @Min(1)
  @Max(12)
  month: number;
}

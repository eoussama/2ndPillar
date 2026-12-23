import { HIJRI_MAX_YEAR, HIJRI_MIN_YEAR } from "@2ndpillar/core";
import { ApiPropertyOptional } from "@nestjs/swagger";

import { IsInt, IsOptional, Max, Min } from "class-validator";
import { ToNumber } from "../../../core";



export class EventsQueryDto {
  @ApiPropertyOptional({
    description: "Hijri year, defaults to the current one.",
    minimum: HIJRI_MIN_YEAR,
    maximum: HIJRI_MAX_YEAR,
    example: 1448,
  })
  @IsOptional()
  @ToNumber()
  @IsInt()
  @Min(HIJRI_MIN_YEAR)
  @Max(HIJRI_MAX_YEAR)
  year?: number;
}

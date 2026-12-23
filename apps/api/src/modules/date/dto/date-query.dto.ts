import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, Matches } from "class-validator";

import { DATE_MESSAGE, DATE_PATTERN } from "../../../core";



export class DateQueryDto {
  @ApiPropertyOptional({
    description: "Gregorian date to get (YYYY-MM-DD), defaults to the current date in Morocco.",
    example: "2026-12-23",
  })
  @IsOptional()
  @Matches(DATE_PATTERN, { message: DATE_MESSAGE })
  date?: string;
}

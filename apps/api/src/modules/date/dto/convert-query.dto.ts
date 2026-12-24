import { Calendar } from "@2ndpillar/core";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

import { IsEnum, IsOptional, Matches } from "class-validator";

import { DATE_MESSAGE, DATE_PATTERN } from "../../../core";



export class ConvertQueryDto {
  @ApiProperty({ description: "Date to convert (YYYY-MM-DD).", example: "1448-07-13" })
  @Matches(DATE_PATTERN, { message: DATE_MESSAGE })
  date: string;

  @ApiPropertyOptional({
    description: "Calendar the date is expressed in.",
    enum: Calendar,
    enumName: "Calendar",
    default: Calendar.Gregorian,
    example: Calendar.Hijri,
  })
  @IsOptional()
  @IsEnum(Calendar)
  from?: Calendar = Calendar.Gregorian;
}

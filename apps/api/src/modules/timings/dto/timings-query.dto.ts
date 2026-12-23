import { HABOUS_DEFAULT_CITY } from "@2ndpillar/adhan";
import { TCoordinates } from "@2ndpillar/core";
import { ApiPropertyOptional } from "@nestjs/swagger";

import { Transform } from "class-transformer";

import { IsInt, IsLatitude, IsLongitude, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateNested } from "class-validator";
import { DATE_MESSAGE, DATE_PATTERN, ToNumber } from "../../../core";



/**
 * @description
 * Reads a position out of a query, as is when it is not one for the validation to reject it.
 *
 * @param value The value of the query.
 * @returns The position, or the value itself when it is not one.
 */
function toPosition(value: unknown): unknown {
  const match = /^(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)$/.exec(String(value));

  return match
    ? Object.assign(new PositionDto(), { latitude: Number(match[1]), longitude: Number(match[2]) })
    : value;
}

export class CityQueryDto {
  @ApiPropertyOptional({
    description: "Identifier of the city, as listed by the cities route. Defaults to Tangier.",
    default: HABOUS_DEFAULT_CITY,
    example: 14,
  })
  @IsOptional()
  @ToNumber()
  @IsInt()
  @Min(1)
  city?: number = HABOUS_DEFAULT_CITY;
}

class PositionDto implements TCoordinates {
  @IsLatitude()
  latitude: number;

  @IsLongitude()
  longitude: number;
}

export class CitiesQueryDto {
  @ApiPropertyOptional({
    description: "Only lists the cities whose name contains this text, in any language.",
    maxLength: 60,
    example: "tang",
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  q?: string;

  @ApiPropertyOptional({
    description: "Sorts the cities from the nearest to the farthest of this position (latitude,longitude).",
    type: String,
    example: "35.77,-5.8",
  })
  @IsOptional()
  @Transform(({ value }) => toPosition(value))
  @ValidateNested({ message: "near must be a latitude and a longitude separated by a comma" })
  near?: PositionDto;
}

export class TimingsQueryDto extends CityQueryDto {
  @ApiPropertyOptional({
    description: "Gregorian date (YYYY-MM-DD), defaults to the current date in Morocco.",
    example: "2026-12-23",
  })
  @IsOptional()
  @Matches(DATE_PATTERN, { message: DATE_MESSAGE })
  date?: string;
}

export class TimingsMonthQueryDto extends CityQueryDto {
  @ApiPropertyOptional({ description: "Gregorian year, defaults to the current one.", example: 2026 })
  @IsOptional()
  @ToNumber()
  @IsInt()
  @Min(1900)
  @Max(2100)
  year?: number;

  @ApiPropertyOptional({
    description: "Gregorian month, starting from 1. Defaults to the current one.",
    minimum: 1,
    maximum: 12,
    example: 12,
  })
  @IsOptional()
  @ToNumber()
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;
}

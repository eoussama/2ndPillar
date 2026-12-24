import { CITIES, HABOUS_DEFAULT_CITY } from "@2ndpillar/adhan";
import { Language, TCoordinates } from "@2ndpillar/core";
import { ApiPropertyOptional } from "@nestjs/swagger";

import { Transform } from "class-transformer";

import { IsEnum, IsInt, IsLatitude, IsLongitude, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateNested } from "class-validator";
import { DATE_MESSAGE, DATE_PATTERN, ToNumber } from "../../../core";



/**
 * @description
 * How many days can be asked for at once.
 */
export const RANGE_MAX_DAYS = 92;

/**
 * @description
 * How many days are sent back when the last one is not told.
 */
export const RANGE_DAYS = 7;

/**
 * @description
 * What the values of a file are separated with.
 */
export const SEPARATORS = { comma: ",", semicolon: ";", tab: "\t" } as const;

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
    description: `Identifier of the city, as listed by the cities route. Defaults to ${CITIES[HABOUS_DEFAULT_CITY].en}.`,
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

export class TimingsRangeQueryDto extends CityQueryDto {
  @ApiPropertyOptional({
    description: "First Gregorian date (YYYY-MM-DD), defaults to the current date in Morocco.",
    example: "2026-12-23",
  })
  @IsOptional()
  @Matches(DATE_PATTERN, { message: DATE_MESSAGE })
  from?: string;

  @ApiPropertyOptional({
    description: `Last Gregorian date (YYYY-MM-DD), which is part of the result. Defaults to ${RANGE_DAYS} days in total, and there can be up to ${RANGE_MAX_DAYS} of them.`,
    example: "2026-12-29",
  })
  @IsOptional()
  @Matches(DATE_PATTERN, { message: DATE_MESSAGE })
  to?: string;
}

export class TimingsFileQueryDto extends TimingsRangeQueryDto {
  @ApiPropertyOptional({
    description: "Language of the names of the columns and of the days.",
    enum: Language,
    enumName: "Language",
    default: Language.Arabic,
    example: Language.English,
  })
  @IsOptional()
  @IsEnum(Language)
  lang: Language = Language.Arabic;

  @ApiPropertyOptional({
    description: "What the values are separated with. Excel expects semicolons in the countries that write decimals with a comma, Morocco included.",
    enum: Object.keys(SEPARATORS),
    default: "comma",
    example: "comma",
  })
  @IsOptional()
  @IsEnum(Object.keys(SEPARATORS), { message: `separator must be one of ${Object.keys(SEPARATORS).join(", ")}` })
  separator: keyof typeof SEPARATORS = "comma";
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

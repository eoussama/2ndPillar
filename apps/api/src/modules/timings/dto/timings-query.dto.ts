import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Matches, Max, Min } from 'class-validator';

import { HABOUS_DEFAULT_CITY } from '@eoussama/adhan';

import { DATE_MESSAGE, DATE_PATTERN } from '../../../core';

export class CityQueryDto {

  @ApiPropertyOptional({
    description: 'Identifier of the city, as listed by the cities route. Defaults to Rabat.',
    default: HABOUS_DEFAULT_CITY,
    example: 14
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  city?: number = HABOUS_DEFAULT_CITY;
}

export class TimingsQueryDto extends CityQueryDto {

  @ApiPropertyOptional({
    description: 'Gregorian date (YYYY-MM-DD), defaults to the current date in Morocco.',
    example: '2026-12-23'
  })
  @IsOptional()
  @Matches(DATE_PATTERN, { message: DATE_MESSAGE })
  date?: string;
}

export class TimingsMonthQueryDto extends CityQueryDto {

  @ApiPropertyOptional({ description: 'Gregorian year, defaults to the current one.', example: 2026 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1900)
  @Max(2100)
  year?: number;

  @ApiPropertyOptional({
    description: 'Gregorian month, starting from 1. Defaults to the current one.',
    minimum: 1,
    maximum: 12,
    example: 12
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;
}

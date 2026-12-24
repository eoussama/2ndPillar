import { PRAYERS, TCity, TCityDistance, TDayTimings, TNextPrayer, TPrayerTimes, TTimingMonth, TTimingRange, TTimings, TTimingTable } from "@2ndpillar/core";

import { TNullable } from "@eoussama/core";
import { ApiProperty, ApiSchema } from "@nestjs/swagger";

import { CoordinatesDto, MonthDto, TarikhDto, TranslationDto } from "../../../core";



@ApiSchema({ name: "City" })
export class CityDto implements TCity {
  @ApiProperty({ description: "Identifier of the city.", example: 14 })
  id: number;

  @ApiProperty({ description: "Name of the city, in Arabic, as published.", example: "طنجة" })
  name: string;

  @ApiProperty({
    description: "Names of the city.",
    type: TranslationDto,
    example: { ar: "طنجة", en: "Tangier", es: "Tánger", fr: "Tanger" },
  })
  names: TranslationDto;

  @ApiProperty({ description: "Coordinates of the city, null when they are not known.", type: CoordinatesDto, nullable: true })
  coordinates: TNullable<CoordinatesDto>;
}

@ApiSchema({ name: "CityDistance" })
export class CityDistanceDto extends CityDto implements TCityDistance {
  @ApiProperty({
    description: "Distance to the given position in kilometers, null when the coordinates of the city are not known. Only sent back along with a position.",
    type: Number,
    required: false,
    nullable: true,
    example: 12.4,
  })
  distance: TNullable<number>;
}

@ApiSchema({ name: "Timings" })
export class TimingsDto implements TTimings {
  @ApiProperty({ description: "Time of the Fajr.", example: "05:53" })
  fajr: string;

  @ApiProperty({ description: "Time of the Dhuhr.", example: "12:27" })
  dhuhr: string;

  @ApiProperty({ description: "Time of the Asr.", example: "14:57" })
  asr: string;

  @ApiProperty({ description: "Time of the Maghrib.", example: "17:20" })
  maghrib: string;

  @ApiProperty({ description: "Time of the Isha.", example: "18:41" })
  isha: string;
}

@ApiSchema({ name: "PrayerTimes" })
export class PrayerTimesDto implements TPrayerTimes {
  @ApiProperty({ description: "Tarikh (Hijri and Gregorian) of the date.", type: TarikhDto })
  date: TarikhDto;

  @ApiProperty({ description: "Time of the sunrise.", example: "07:26" })
  sunrise: string;

  @ApiProperty({ description: "Prayer timings.", type: TimingsDto })
  prayers: TimingsDto;
}

@ApiSchema({ name: "DayTimings" })
export class DayTimingsDto extends PrayerTimesDto implements TDayTimings {
  @ApiProperty({ description: "The city.", type: CityDto })
  city: CityDto;

  @ApiProperty({ description: "Time zone the times are expressed in.", example: "GMT" })
  timezone: string;
}

@ApiSchema({ name: "RangeDay" })
export class RangeDayDto extends PrayerTimesDto {
  @ApiProperty({ description: "Time zone the times are expressed in.", example: "GMT" })
  timezone: string;
}

@ApiSchema({ name: "TimingRange" })
export class TimingRangeDto implements TTimingRange {
  @ApiProperty({ description: "The city.", type: CityDto })
  city: CityDto;

  @ApiProperty({ description: "First Gregorian date that was asked for.", example: "2026-12-23" })
  from: string;

  @ApiProperty({ description: "Last Gregorian date that was asked for.", example: "2026-12-29" })
  to: string;

  @ApiProperty({ description: "Prayer times of the days, without the ones that are not published.", type: [RangeDayDto] })
  days: RangeDayDto[];
}

@ApiSchema({ name: "NextPrayer" })
export class NextPrayerDto implements TNextPrayer {
  @ApiProperty({ description: "The city.", type: CityDto })
  city: CityDto;

  @ApiProperty({ description: "Time zone the time is expressed in.", example: "GMT" })
  timezone: string;

  @ApiProperty({ description: "Identifier of the prayer.", enum: PRAYERS, example: "maghrib" })
  prayer: keyof TTimings;

  @ApiProperty({
    description: "Name of the prayer.",
    type: TranslationDto,
    example: { ar: "المغرب", en: "Maghrib", es: "Magrib", fr: "Maghrib" },
  })
  name: TranslationDto;

  @ApiProperty({ description: "Tarikh (Hijri and Gregorian) of the prayer.", type: TarikhDto })
  date: TarikhDto;

  @ApiProperty({ description: "Time of the prayer.", example: "17:20" })
  time: string;

  @ApiProperty({ description: "Unix timestamp of the prayer, in seconds.", example: 1798046400 })
  timestamp: number;

  @ApiProperty({ description: "Number of seconds left until the prayer.", example: 5400 })
  secondsLeft: number;
}

@ApiSchema({ name: "TimingMonth" })
export class TimingMonthDto implements TTimingMonth {
  @ApiProperty({ description: "Gregorian year.", example: 2026 })
  year: number;

  @ApiProperty({
    description: "Gregorian month.",
    type: MonthDto,
    example: { number: 12, name: { ar: "دجنبر", en: "December", es: "Diciembre", fr: "Décembre" } },
  })
  month: MonthDto;
}

@ApiSchema({ name: "TimingTable" })
export class TimingTableDto extends TimingMonthDto implements TTimingTable {
  @ApiProperty({ description: "The city.", type: CityDto })
  city: CityDto;

  @ApiProperty({ description: "Time zone the times are expressed in.", example: "GMT" })
  timezone: string;

  @ApiProperty({ description: "Prayer times of every day of the month.", type: [PrayerTimesDto] })
  days: PrayerTimesDto[];
}

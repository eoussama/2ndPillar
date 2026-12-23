import { ApiProperty, ApiSchema } from '@nestjs/swagger';

import { TCity, TDayTimings, TPrayerTimes, TTimingTable, TTimings } from '@eoussama/core';

import { MonthDto, TarikhDto } from '../../../core';

const month = { number: 12, name: { ar: 'دجنبر', en: 'December', es: 'Diciembre', fr: 'Décembre' } };

@ApiSchema({ name: 'City' })
export class CityDto implements TCity {

  @ApiProperty({ description: 'Identifier of the city.', example: 14 })
  id: number;

  @ApiProperty({ description: 'Name of the city, in Arabic.', example: 'طنجة' })
  name: string;
}

@ApiSchema({ name: 'Timings' })
export class TimingsDto implements TTimings {

  @ApiProperty({ description: 'Time of the Fajr.', example: '05:53' })
  fajr: string;

  @ApiProperty({ description: 'Time of the Dhuhr.', example: '12:27' })
  dhuhr: string;

  @ApiProperty({ description: 'Time of the Asr.', example: '14:57' })
  asr: string;

  @ApiProperty({ description: 'Time of the Maghrib.', example: '17:20' })
  maghrib: string;

  @ApiProperty({ description: 'Time of the Isha.', example: '18:41' })
  isha: string;
}

@ApiSchema({ name: 'PrayerTimes' })
export class PrayerTimesDto implements TPrayerTimes {

  @ApiProperty({ description: 'Tarikh (Hijri and Gregorian) of the date.', type: TarikhDto })
  date: TarikhDto;

  @ApiProperty({ description: 'Time of the sunrise.', example: '07:26' })
  sunrise: string;

  @ApiProperty({ description: 'Prayer timings.', type: TimingsDto })
  prayers: TimingsDto;
}

@ApiSchema({ name: 'DayTimings' })
export class DayTimingsDto extends PrayerTimesDto implements TDayTimings {

  @ApiProperty({ description: 'The city.', type: CityDto })
  city: CityDto;

  @ApiProperty({ description: 'Time zone the times are expressed in.', example: 'GMT' })
  timezone: string;
}

@ApiSchema({ name: 'TimingTable' })
export class TimingTableDto implements TTimingTable {

  @ApiProperty({ description: 'The city.', type: CityDto })
  city: CityDto;

  @ApiProperty({ description: 'Time zone the times are expressed in.', example: 'GMT' })
  timezone: string;

  @ApiProperty({ description: 'Gregorian year.', example: 2026 })
  year: number;

  @ApiProperty({ description: 'Gregorian month.', type: MonthDto, example: month })
  month: MonthDto;

  @ApiProperty({ description: 'Prayer times of every day of the month.', type: [PrayerTimesDto] })
  days: PrayerTimesDto[];
}

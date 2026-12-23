import { TCalendarMonth, TCalendarMonthSummary, TCalendarYear } from "@2ndpillar/core";

import { ApiProperty, ApiSchema } from "@nestjs/swagger";

import { MonthDto, TarikhDto } from "../../../core";
import { EventDto } from "../../date/dto";



@ApiSchema({ name: "CalendarMonthSummary" })
export class CalendarMonthSummaryDto implements TCalendarMonthSummary {
  @ApiProperty({ description: "Hijri year.", example: 1448 })
  year: number;

  @ApiProperty({ description: "Hijri month.", type: MonthDto })
  month: MonthDto;

  @ApiProperty({ description: "Number of days of the month (29 or 30).", example: 29 })
  length: number;

  @ApiProperty({ description: "Gregorian date of the first day of the month (YYYY-MM-DD).", example: "2026-12-11" })
  start: string;

  @ApiProperty({ description: "Gregorian date of the last day of the month (YYYY-MM-DD).", example: "2027-01-08" })
  end: string;

  @ApiProperty({
    description: "Whether the start or the length of the month was calculated rather than announced by the Ministry of Habous.",
    example: true,
  })
  estimated: boolean;
}

@ApiSchema({ name: "CalendarMonth" })
export class CalendarMonthDto extends CalendarMonthSummaryDto implements TCalendarMonth {
  @ApiProperty({ description: "Days of the month.", type: [TarikhDto] })
  days: TarikhDto[];

  @ApiProperty({ description: "Notable dates of the month.", type: [EventDto] })
  events: EventDto[];
}

@ApiSchema({ name: "CalendarYear" })
export class CalendarYearDto implements TCalendarYear {
  @ApiProperty({ description: "Hijri year.", example: 1448 })
  year: number;

  @ApiProperty({ description: "Number of days of the year.", example: 355 })
  length: number;

  @ApiProperty({ description: "Months of the year.", type: [CalendarMonthSummaryDto] })
  months: CalendarMonthSummaryDto[];
}

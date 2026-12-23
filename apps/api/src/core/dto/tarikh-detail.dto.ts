import { TTarikhDetail } from "@2ndpillar/core";

import { ApiProperty, ApiSchema } from "@nestjs/swagger";

import { DayDto } from "./day.dto";
import { MonthDto } from "./month.dto";



@ApiSchema({ name: "TarikhDetail" })
export class TarikhDetailDto implements TTarikhDetail {
  @ApiProperty({ description: "The date as YYYY-MM-DD.", example: "1448-07-13" })
  date: string;

  @ApiProperty({ description: "Year.", example: 1448 })
  year: number;

  @ApiProperty({ description: "Month.", type: MonthDto })
  month: MonthDto;

  @ApiProperty({ description: "Day of the month.", type: DayDto })
  day: DayDto;
}

import { TMonth } from "@2ndpillar/core";

import { ApiProperty, ApiSchema } from "@nestjs/swagger";

import { TranslationDto } from "./translation.dto";



@ApiSchema({ name: "Month" })
export class MonthDto implements TMonth {
  @ApiProperty({ description: "Month number, starting from 1.", example: 7 })
  number: number;

  @ApiProperty({ description: "Name of the month.", type: TranslationDto })
  name: TranslationDto;
}

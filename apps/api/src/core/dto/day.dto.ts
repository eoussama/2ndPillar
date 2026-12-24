import { TDay } from "@2ndpillar/core";

import { ApiProperty, ApiSchema } from "@nestjs/swagger";

import { TranslationDto } from "./translation.dto";



const name = { ar: "الأربعاء", en: "Wednesday", es: "Miércoles", fr: "Mercredi" };

@ApiSchema({ name: "Day" })
export class DayDto implements TDay {
  @ApiProperty({ description: "Day of the week, from 0 (Sunday) to 6 (Saturday).", example: 3 })
  weekDay: number;

  @ApiProperty({ description: "Day of the month.", example: 13 })
  monthDay: number;

  @ApiProperty({ description: "Name of the day.", type: TranslationDto, example: name })
  name: TranslationDto;
}

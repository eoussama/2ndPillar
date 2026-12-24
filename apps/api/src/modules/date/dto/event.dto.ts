import { TEvent } from "@2ndpillar/core";

import { ApiProperty, ApiSchema } from "@nestjs/swagger";

import { TarikhDto, TranslationDto } from "../../../core";



const name = { ar: "عيد الفطر", en: "Eid al-Fitr", es: "Eid al-Fitr", fr: "Aïd al-Fitr" };

@ApiSchema({ name: "Event" })
export class EventDto implements TEvent {
  @ApiProperty({ description: "Identifier of the event.", example: "eid-al-fitr" })
  id: string;

  @ApiProperty({ description: "Name of the event.", type: TranslationDto, example: name })
  name: TranslationDto;

  @ApiProperty({ description: "Date of the event.", type: TarikhDto })
  date: TarikhDto;

  @ApiProperty({
    description: "Number of days left until the event, negative when it has already passed.",
    example: 76,
  })
  daysLeft: number;
}

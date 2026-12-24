import { TTarikh } from "@2ndpillar/core";

import { ApiProperty, ApiSchema } from "@nestjs/swagger";

import { TarikhDetailDto } from "./tarikh-detail.dto";



@ApiSchema({ name: "Tarikh" })
export class TarikhDto implements TTarikh {
  @ApiProperty({ description: "Unix timestamp (seconds) of the date at midnight UTC.", example: 1797984000 })
  timestamp: number;

  @ApiProperty({
    description: "Whether the Hijri date was calculated rather than taken from a month start announced by the Ministry of Habous.",
    example: false,
  })
  estimated: boolean;

  @ApiProperty({ description: "Hijri date.", type: TarikhDetailDto })
  hijri: TarikhDetailDto;

  @ApiProperty({ description: "Gregorian date.", type: TarikhDetailDto })
  gregorian: TarikhDetailDto;
}

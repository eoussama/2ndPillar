import { ApiProperty, ApiSchema } from "@nestjs/swagger";

import { TIndex } from "../types";



@ApiSchema({ name: "Index" })
export class IndexDto implements TIndex {
  @ApiProperty({ description: "Name of the API.", example: "The Second Pillar" })
  name: string;

  @ApiProperty({ description: "The link to the home of the API.", example: "https://github.com/eoussama/2ndPillar" })
  home: string;

  @ApiProperty({ description: "Version of the API.", example: "1" })
  version: string;

  @ApiProperty({ description: "Description of the API.", example: "إِنَّ ٱلصَّلَوٰةَ كَانَتۡ عَلَى ٱلۡمُؤۡمِنِينَ كِتَٰبٗا مَّوۡقُوتٗا" })
  description: string;
}

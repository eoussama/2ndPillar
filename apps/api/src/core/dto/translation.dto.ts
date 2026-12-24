import { TTranslation } from "@2ndpillar/core";

import { ApiProperty, ApiSchema } from "@nestjs/swagger";



@ApiSchema({ name: "Translation" })
export class TranslationDto implements TTranslation {
  @ApiProperty({ description: "Arabic translation.", example: "رجب" })
  ar: string;

  @ApiProperty({ description: "English translation.", example: "Rajab" })
  en: string;

  @ApiProperty({ description: "Spanish translation.", example: "Rayab" })
  es: string;

  @ApiProperty({ description: "French translation.", example: "Rajab" })
  fr: string;
}

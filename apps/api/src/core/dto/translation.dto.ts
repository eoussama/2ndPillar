import { ApiProperty, ApiSchema } from '@nestjs/swagger';

import { TTranslation } from '@eoussama/core';

@ApiSchema({ name: 'Translation' })
export class TranslationDto implements TTranslation {

  @ApiProperty({ description: 'Arabic translation.', example: 'رجب' })
  ar: string;

  @ApiProperty({ description: 'English translation.', example: 'Rajab' })
  en: string;

  @ApiProperty({ description: 'Spanish translation.', example: 'Rayab' })
  es: string;

  @ApiProperty({ description: 'French translation.', example: 'Rajab' })
  fr: string;
}

import { ApiProperty, ApiSchema } from '@nestjs/swagger';

import { TError } from '@eoussama/core';

@ApiSchema({ name: 'Error' })
export class ErrorDto implements TError {

  @ApiProperty({ description: 'HTTP status code.', example: 400 })
  status: number;

  @ApiProperty({ description: 'Machine-readable error code.', example: 'BAD_REQUEST' })
  code: string;

  @ApiProperty({ description: 'Human-readable error message.', example: 'Validation failed' })
  message: string;

  @ApiProperty({
    description: 'Additional details, e.g. the list of validation errors.',
    type: [String],
    example: ['date must be formatted as YYYY-MM-DD']
  })
  details: string[];
}

import { TResponse } from "@2ndpillar/core";

import { ApiProperty, ApiSchema } from "@nestjs/swagger";

import { ErrorDto } from "./error.dto";



@ApiSchema({ name: "Failure" })
export class FailureDto implements TResponse<null> {
  @ApiProperty({ description: "Whether the request succeeded.", example: false })
  success: boolean;

  @ApiProperty({ description: "The error.", type: ErrorDto })
  error: ErrorDto;

  @ApiProperty({ description: "Always null on failure.", type: Object, nullable: true, example: null })
  result: null;
}

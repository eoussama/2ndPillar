import { applyDecorators, Type } from '@nestjs/common';
import { ApiExtraModels, ApiOkResponse, getSchemaPath } from '@nestjs/swagger';

/**
 * @description
 * Options of a documented result.
 */
type TApiResultOptions = {

  /**
   * @description
   * Whether the result is a list of the model.
   */
  isArray?: boolean

  /**
   * @description
   * Description of the response.
   */
  description?: string
}

/**
 * @description
 * Documents the successful response of a route,
 * i.e. its result within the response wrapper.
 *
 * @param model The model of the result.
 * @param options The options of the result.
 */
export function ApiResult(model: Type<unknown>, options: TApiResultOptions = {}) {
  const reference = { $ref: getSchemaPath(model) };

  return applyDecorators(
    ApiExtraModels(model),
    ApiOkResponse({
      description: options.description ?? 'The request succeeded.',
      schema: {
        type: 'object',
        required: ['success', 'error', 'result'],
        properties: {
          success: { type: 'boolean', description: 'Whether the request succeeded.', example: true },
          error: { type: 'object', description: 'Always null on success.', nullable: true, example: null },
          result: options.isArray ? { type: 'array', items: reference } : reference
        }
      }
    })
  );
}

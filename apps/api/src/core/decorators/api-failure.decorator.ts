import { applyDecorators, HttpStatus } from "@nestjs/common";
import { ApiResponse } from "@nestjs/swagger";

import { FailureDto } from "../dto";



/**
 * @description
 * Descriptions of the documented failures.
 */
const descriptions: Partial<Record<HttpStatus, string>> = {
  [HttpStatus.BAD_REQUEST]: "The request is not valid.",
  [HttpStatus.NOT_FOUND]: "What was requested does not exist or is not published yet.",
  [HttpStatus.TOO_MANY_REQUESTS]: "Too many requests were sent.",
  [HttpStatus.BAD_GATEWAY]: "The Ministry of Habous could not be reached or sent back something unexpected.",
};

/**
 * @description
 * Documents the failed responses of a route. Too many requests
 * is always documented, as every route is throttled.
 *
 * @param statuses The HTTP status codes the route can fail with.
 * @returns The decorator.
 */
export function ApiFailure(...statuses: HttpStatus[]) {
  const all = [...new Set([...statuses, HttpStatus.TOO_MANY_REQUESTS])].sort((a, b) => a - b);

  return applyDecorators(
    ...all.map(status => ApiResponse({
      status,
      type: FailureDto,
      description: descriptions[status] ?? "The request failed.",
    })),
  );
}

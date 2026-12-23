import type { TNullable } from "@eoussama/core";

import type { TApiError } from "./error.type";



/**
 * @description
 * Wrapper around every response of the API.
 */
export type TResponse<T = unknown> = {

  /**
   * @description
   * Whether the request succeeded.
   */
  success: boolean;

  /**
   * @description
   * The error, null on success.
   */
  error: TNullable<TApiError>;

  /**
   * @description
   * The result, null on failure.
   */
  result: TNullable<T>;
};

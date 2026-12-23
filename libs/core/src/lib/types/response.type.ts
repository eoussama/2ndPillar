import { TError } from "./error.type"
import { TNullable } from "./nullable.type"

/**
 * @description
 * Wrapper around every response of the API.
 */
export type TResponse<T = unknown> = {

  /**
   * @description
   * Whether the request succeeded.
   */
  success: boolean

  /**
   * @description
   * The error, null on success.
   */
  error: TNullable<TError>

  /**
   * @description
   * The result, null on failure.
   */
  result: TNullable<T>
}

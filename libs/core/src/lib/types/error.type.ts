/**
 * @description
 * Error returned by the API.
 */
export type TApiError = {

  /**
   * @description
   * HTTP status code.
   */
  status: number;

  /**
   * @description
   * Machine-readable error code, e.g. `NOT_FOUND`.
   */
  code: string;

  /**
   * @description
   * Human-readable error message.
   */
  message: string;

  /**
   * @description
   * Additional details, e.g. the list of validation errors.
   */
  details: string[];
};

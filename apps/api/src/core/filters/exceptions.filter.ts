import type { ServerResponse } from "node:http";
import { TApiError, TResponse } from "@2ndpillar/core";
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from "@nestjs/common";
import { APP_FILTER, HttpAdapterHost } from "@nestjs/core";



/**
 * @description
 * Wraps every error into the response wrapper.
 */
@Catch()
export class ExceptionsFilter implements ExceptionFilter {
  // #region Properties

  private readonly logger = new Logger(ExceptionsFilter.name);

  // #endregion

  // #region Constructor

  constructor(private readonly httpAdapterHost: HttpAdapterHost) { }

  // #endregion

  // #region Methods

  /**
   * @description
   * Responds with what went wrong.
   *
   * @param exception The exception that was thrown.
   * @param host The request it was thrown by.
   */
  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const error = this.toError(exception);
    const body: TResponse<null> = { success: false, error, result: null };

    // HTTP errors are deliberate, anything else is not.
    if (!(exception instanceof HttpException)) {
      this.logger.error(exception instanceof Error ? exception.stack : exception);
    }

    const response = host.switchToHttp().getResponse<ServerResponse>();

    // The route may have set these for the response it did not get to send, which may be a file.
    response.removeHeader("Content-Disposition");
    httpAdapter.setHeader(response, "Cache-Control", "no-store");
    httpAdapter.setHeader(response, "Content-Type", "application/json; charset=utf-8");
    httpAdapter.reply(response, body, error.status);
  }

  /**
   * @description
   * Describes an exception without leaking what is internal.
   *
   * @param exception The exception that was thrown.
   * @returns The error to respond with.
   */
  private toError(exception: unknown): TApiError {
    if (!(exception instanceof HttpException)) {
      return this.build(HttpStatus.INTERNAL_SERVER_ERROR, "Internal server error");
    }

    const status = exception.getStatus();
    const { message } = exception.getResponse() as { message?: unknown };

    // The validation pipe reports every validation error at once.
    if (Array.isArray(message)) {
      return this.build(status, "Validation failed", message.map(String));
    }

    return this.build(status, exception.message);
  }

  /**
   * @description
   * Builds an error.
   *
   * @param status The HTTP status code.
   * @param message The error message.
   * @param details The additional details.
   * @returns The error to respond with.
   */
  private build(status: number, message: string, details: string[] = []): TApiError {
    return {
      status,
      code: HttpStatus[status] ?? "UNKNOWN",
      message,
      details,
    };
  }

  // #endregion
}

export const exceptionsProvider = {
  provide: APP_FILTER,
  useClass: ExceptionsFilter,
};

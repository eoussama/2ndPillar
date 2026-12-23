import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { APP_FILTER, HttpAdapterHost } from '@nestjs/core';
import { ThrottlerException } from '@nestjs/throttler';

import { TError, TResponse } from '@eoussama/core';

/**
 * @description
 * Wraps every error into the response wrapper.
 */
@Catch()
export class ExceptionsFilter implements ExceptionFilter {

  //#region Properties

  private readonly logger = new Logger(ExceptionsFilter.name);

  //#endregion

  //#region Constructor

  constructor(private readonly httpAdapterHost: HttpAdapterHost) { }

  //#endregion

  //#region Methods

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const error = this.toError(exception);
    const body: TResponse<null> = { success: false, error, result: null };

    // HTTP errors are deliberate, anything else is not.
    if (!(exception instanceof HttpException)) {
      this.logger.error(exception instanceof Error ? exception.stack : exception);
    }

    httpAdapter.reply(host.switchToHttp().getResponse(), body, error.status);
  }

  /**
   * @description
   * Describes an exception without leaking what is internal.
   *
   * @param exception The exception that was thrown.
   */
  private toError(exception: unknown): TError {
    if (!(exception instanceof HttpException)) {
      return this.build(HttpStatus.INTERNAL_SERVER_ERROR, 'Internal server error');
    }

    const status = exception.getStatus();

    if (exception instanceof ThrottlerException) {
      return this.build(status, 'Too many requests');
    }

    const response = exception.getResponse();
    const message = typeof response === 'string' ? response : (response as { message?: unknown }).message;

    // The validation pipe reports every validation error at once.
    if (Array.isArray(message)) {
      return this.build(status, 'Validation failed', message.map(String));
    }

    return this.build(status, typeof message === 'string' ? message : exception.message);
  }

  /**
   * @description
   * Builds an error.
   *
   * @param status The HTTP status code.
   * @param message The error message.
   * @param details The additional details.
   */
  private build(status: number, message: string, details: string[] = []): TError {
    return {
      status,
      code: HttpStatus[status] ?? 'UNKNOWN',
      message,
      details
    };
  }

  //#endregion
}

export const exceptionsProvider = {
  provide: APP_FILTER,
  useClass: ExceptionsFilter
};

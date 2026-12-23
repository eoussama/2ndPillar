import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { Observable, map } from 'rxjs';

import { TResponse } from '@eoussama/core';

/**
 * @description
 * Wraps whatever a route returns into the response wrapper.
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, TResponse<T>> {

  //#region Methods

  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<TResponse<T>> {
    return next.handle().pipe(
      map(result => ({
        success: true,
        error: null,
        result: result ?? null
      }))
    );
  }

  //#endregion
}

export const responseProvider = {
  provide: APP_INTERCEPTOR,
  useClass: ResponseInterceptor
};

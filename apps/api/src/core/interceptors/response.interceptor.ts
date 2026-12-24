import type { TResponse } from "@2ndpillar/core";
import type { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";
import type { Observable } from "rxjs";
import { Injectable } from "@nestjs/common";
import { APP_INTERCEPTOR, Reflector } from "@nestjs/core";
import { map } from "rxjs";
import { RAW_KEY } from "../decorators";



/**
 * @description
 * Wraps whatever a route returns into the response wrapper,
 * besides the routes that opted out of it.
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, T | TResponse<T>> {
  // #region Constructor

  constructor(private readonly reflector: Reflector) { }

  // #endregion

  // #region Methods

  /**
   * @description
   * Wraps the result of a route.
   *
   * @param context The route.
   * @param next What handles the request.
   * @returns The wrapped result.
   */
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<T | TResponse<T>> {
    if (this.reflector.getAllAndOverride<boolean>(RAW_KEY, [context.getHandler(), context.getClass()])) {
      return next.handle();
    }

    return next.handle().pipe(
      map(result => ({
        success: true,
        error: null,
        result: result ?? null,
      })),
    );
  }

  // #endregion
}

export const responseProvider = {
  provide: APP_INTERCEPTOR,
  useClass: ResponseInterceptor,
};

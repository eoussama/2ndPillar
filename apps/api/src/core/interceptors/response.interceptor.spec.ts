import { TResponse } from "@2ndpillar/core";
import { CallHandler, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { lastValueFrom, of } from "rxjs";

import { Raw } from "../decorators";

import { ResponseInterceptor } from "./response.interceptor";



describe("responseInterceptor", () => {
  class Controller {
    wrapped() { return null; }

    @Raw()
    raw() { return null; }
  }

  const interceptor = new ResponseInterceptor(new Reflector());
  const contextOf = (handler: () => unknown) => ({ getHandler: () => handler, getClass: () => Controller }) as unknown as ExecutionContext;
  const context = contextOf(Controller.prototype.wrapped);
  const handle = (value: unknown): CallHandler => ({ handle: () => of(value) });
  const intercept = async (value: unknown) => await lastValueFrom(interceptor.intercept(context, handle(value))) as TResponse;

  it("should wrap the result", async () => {
    const response = await lastValueFrom(interceptor.intercept(context, handle({ name: "The Second Pillar" })));

    expect(response).toEqual({
      success: true,
      error: null,
      result: { name: "The Second Pillar" },
    });
  });

  it("should wrap lists and falsy results as they are", async () => {
    expect((await intercept([1, 2])).result).toEqual([1, 2]);
    expect((await intercept(0)).result).toEqual(0);
    expect((await intercept(false)).result).toEqual(false);
  });

  it("should wrap the absence of result as null", async () => {
    const response = await lastValueFrom(interceptor.intercept(context, handle(undefined)));

    expect(response).toEqual({ success: true, error: null, result: null });
  });

  it("should send what a raw route returns as is", async () => {
    const response = await lastValueFrom(interceptor.intercept(contextOf(Controller.prototype.raw), handle("BEGIN:VCALENDAR")));

    expect(response).toEqual("BEGIN:VCALENDAR");
  });
});

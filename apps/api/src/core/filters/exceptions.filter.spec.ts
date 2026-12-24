import { ArgumentsHost, BadGatewayException, BadRequestException, HttpException, Logger, NotFoundException } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { ThrottlerException } from "@nestjs/throttler";

import { ExceptionsFilter } from "./exceptions.filter";



describe("exceptionsFilter", () => {
  const reply = jest.fn();
  const setHeader = jest.fn();
  const response = { removeHeader: jest.fn() };
  const host = { switchToHttp: () => ({ getResponse: () => response }) } as ArgumentsHost;
  const filter = new ExceptionsFilter({ httpAdapter: { reply, setHeader } } as unknown as HttpAdapterHost);

  beforeEach(() => {
    reply.mockClear();
    jest.spyOn(Logger.prototype, "error").mockImplementation();
  });

  afterEach(() => jest.restoreAllMocks());

  it("should wrap HTTP errors", () => {
    filter.catch(new NotFoundException("City 999 does not exist"), host);

    expect(reply).toHaveBeenCalledWith(response, {
      success: false,
      error: { status: 404, code: "NOT_FOUND", message: "City 999 does not exist", details: [] },
      result: null,
    }, 404);
  });

  it("should default the message of HTTP errors", () => {
    filter.catch(new NotFoundException(), host);

    expect(reply.mock.calls[0][1].error).toEqual({ status: 404, code: "NOT_FOUND", message: "Not Found", details: [] });
  });

  it("should wrap HTTP errors no matter what they come with", () => {
    filter.catch(new HttpException("Nope", 404), host);
    filter.catch(new HttpException({ reason: "Nope" }, 599), host);

    expect(reply.mock.calls[0][1].error).toEqual({ status: 404, code: "NOT_FOUND", message: "Nope", details: [] });
    expect(reply.mock.calls[1][1].error).toEqual({ status: 599, code: "UNKNOWN", message: "Http Exception", details: [] });
  });

  it("should list validation errors as details", () => {
    filter.catch(new BadRequestException(["date must be formatted as YYYY-MM-DD", "city must be an integer number"]), host);

    expect(reply.mock.calls[0][1].error).toEqual({
      status: 400,
      code: "BAD_REQUEST",
      message: "Validation failed",
      details: ["date must be formatted as YYYY-MM-DD", "city must be an integer number"],
    });
  });

  it("should wrap throttled requests", () => {
    filter.catch(new ThrottlerException("Too many requests"), host);

    expect(reply.mock.calls[0][1].error).toEqual({
      status: 429,
      code: "TOO_MANY_REQUESTS",
      message: "Too many requests",
      details: [],
    });
    expect(reply.mock.calls[0][2]).toEqual(429);
  });

  it("should hide and log unexpected errors", () => {
    filter.catch(new Error("connect ECONNREFUSED 10.0.0.1"), host);

    expect(reply).toHaveBeenCalledWith(response, {
      success: false,
      error: { status: 500, code: "INTERNAL_SERVER_ERROR", message: "Internal server error", details: [] },
      result: null,
    }, 500);
    expect(Logger.prototype.error).toHaveBeenCalledTimes(1);
    expect(Logger.prototype.error).toHaveBeenCalledWith(expect.stringMatching(/ECONNREFUSED 10\.0\.0\.1\n\s+at /));
  });

  it("should log what is not even an error", () => {
    filter.catch("Nope", host);

    expect(reply.mock.calls[0][2]).toEqual(500);
    expect(Logger.prototype.error).toHaveBeenCalledWith("Nope");
  });

  it("should never let errors be cached, nor be sent as anything but JSON", () => {
    filter.catch(new NotFoundException(), host);

    expect(setHeader).toHaveBeenCalledWith(response, "Cache-Control", "no-store");
    expect(setHeader).toHaveBeenCalledWith(response, "Content-Type", "application/json; charset=utf-8");
  });

  it("should not log HTTP errors", () => {
    filter.catch(new BadRequestException("Nope"), host);
    filter.catch(new BadGatewayException("Nope"), host);

    expect(Logger.prototype.error).not.toHaveBeenCalled();
  });
});

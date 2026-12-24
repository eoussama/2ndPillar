import { HttpStatus } from "@nestjs/common";
import { plainToInstance } from "class-transformer";
import { ApiFailure } from "./api-failure.decorator";
import { ToNumber } from "./to-number.decorator";



describe("apiFailure", () => {
  const document = (...statuses: HttpStatus[]): Record<string, { description: string }> => {
    class Controller {
      @ApiFailure(...statuses)
      get() {}
    }

    return Reflect.getMetadata("swagger/apiResponse", Controller.prototype.get);
  };

  it("should always document that requests are limited", () => {
    expect(Object.keys(document())).toEqual(["429"]);
    expect(Object.keys(document(HttpStatus.TOO_MANY_REQUESTS))).toEqual(["429"]);
    expect(Object.keys(document(HttpStatus.BAD_GATEWAY, HttpStatus.NOT_FOUND))).toEqual(["404", "429", "502"]);
  });

  it("should describe every failure", () => {
    const failures = document(HttpStatus.NOT_FOUND, HttpStatus.I_AM_A_TEAPOT);

    expect(failures[404].description).toEqual("What was requested does not exist or is not published yet.");
    expect(failures[418].description).toEqual("The request failed.");
  });
});

describe("toNumber", () => {
  class Query {
    @ToNumber()
    value?: number;
  }

  const read = (value: unknown) => plainToInstance(Query, { value }).value;

  it("should read numbers", () => {
    expect(read("14")).toEqual(14);
    expect(read("-7.59")).toEqual(-7.59);
  });

  it("should leave out what is not there", () => {
    expect(read(undefined)).toBeUndefined();
    expect(read(null)).toBeNull();
  });

  it("should not take anything else for a number", () => {
    for (const value of ["", "  ", "Tangier", ["1", "2"], ["1"]]) {
      expect(read(value)).toBeNaN();
    }
  });
});

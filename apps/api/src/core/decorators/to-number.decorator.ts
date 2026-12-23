import { Transform } from "class-transformer";



/**
 * @description
 * Reads a parameter as a number, for the validation to be able to check it.
 *
 * Blank and repeated parameters are not numbers, although `Number("")` is `0`.
 *
 * @returns The decorator.
 */
export function ToNumber() {
  return Transform(({ value }) => {
    if (value === undefined || value === null) {
      return value;
    }

    return typeof value === "string" && value.trim() !== "" ? Number(value) : Number.NaN;
  }, { toClassOnly: true });
}

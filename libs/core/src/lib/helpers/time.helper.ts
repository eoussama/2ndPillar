import type { TNullable } from "@eoussama/core";
import { SECONDS_PER_DAY } from "./date.helper";



/**
 * @description
 * Gets the offset of a time zone from UTC, in minutes, null when
 * the time zone is not expressed as an offset, e.g. `GMT+1`.
 *
 * @param timezone The time zone.
 * @returns The offset in minutes, null when it is not a time zone.
 */
export function parseTimezone(timezone: string): TNullable<number> {
  const value = timezone.trim();
  const match = /^(?:GMT|UTC|Z)?\s*(?:([+-])\s*(\d{1,2})(?::?([0-5]\d))?)?$/i.exec(value);

  if (!match || value === "") {
    return null;
  }

  const [, sign, hours = "0", minutes = "0"] = match;
  const offset = Number.parseInt(hours, 10) * 60 + Number.parseInt(minutes, 10);

  // Not to return -0.
  return sign === "-" && offset > 0 ? -offset : offset;
}

/**
 * @description
 * Gets the Unix timestamp (seconds) of a time of the day.
 *
 * @param epochDay The date, as a number of days since 1970-01-01.
 * @param time The time (HH:MM).
 * @param offset The offset of the time from UTC, in minutes.
 * @returns The number of seconds since the Unix epoch.
 */
export function toTimestamp(epochDay: number, time: string, offset = 0): number {
  const [hours, minutes] = time.split(":").map(Number);

  return epochDay * SECONDS_PER_DAY + ((hours * 60) + minutes - offset) * 60;
}

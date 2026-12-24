import type { TNullable } from "@eoussama/core";

import type { TDateParts } from "../types";



/**
 * @description
 * Number of milliseconds in a day.
 */
export const MS_PER_DAY = 86400000;

/**
 * @description
 * Number of seconds in a day.
 */
export const SECONDS_PER_DAY = 86400;

/**
 * @description
 * Converts a Gregorian date to the number of days since 1970-01-01.
 *
 * @param year The Gregorian year.
 * @param month The Gregorian month, starting from 1.
 * @param day The day of the month.
 * @returns The number of days since the Unix epoch.
 */
export function toEpochDay(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

/**
 * @description
 * Converts a number of days since 1970-01-01 to a Gregorian date.
 *
 * @param epochDay The number of days since 1970-01-01.
 * @returns The parts of the date.
 */
export function fromEpochDay(epochDay: number): TDateParts {
  const date = new Date(epochDay * MS_PER_DAY);

  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

/**
 * @description
 * Gets the day of the week, from 0 (Sunday) to 6 (Saturday).
 *
 * @param epochDay The number of days since 1970-01-01.
 * @returns The day of the week, 0 being Sunday.
 */
export function getWeekDay(epochDay: number): number {
  // 1970-01-01 was a Thursday.
  return (((epochDay + 4) % 7) + 7) % 7;
}

/**
 * @description
 * Gets the current date for a given offset from UTC,
 * as a number of days since 1970-01-01.
 *
 * @param offset The offset from UTC, in minutes.
 * @param now The current time, in milliseconds since the Unix epoch.
 * @returns The epoch day of the current date.
 */
export function getToday(offset = 0, now = Date.now()): number {
  return Math.floor((now + offset * 60000) / MS_PER_DAY);
}

/**
 * @description
 * Formats a date as YYYY-MM-DD.
 *
 * @param date The date to format.
 * @returns The date, as YYYY-MM-DD.
 */
export function formatDate(date: TDateParts): string {
  const pad = (value: number, length: number) => String(value).padStart(length, "0");

  return `${pad(date.year, 4)}-${pad(date.month, 2)}-${pad(date.day, 2)}`;
}

/**
 * @description
 * Parses a YYYY-MM-DD date, Hijri or Gregorian,
 * without checking that the date exists.
 *
 * @param value The value to parse.
 * @returns The parts of the date, null when it is not formatted as one.
 */
export function parseDate(value: string): TNullable<TDateParts> {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");

  if (!match) {
    return null;
  }

  return {
    year: parseInt(match[1], 10),
    month: parseInt(match[2], 10),
    day: parseInt(match[3], 10),
  };
}

/**
 * @description
 * Parses a YYYY-MM-DD Gregorian date into a number of days
 * since 1970-01-01, null when the date does not exist.
 *
 * @param value The value to parse.
 * @returns The epoch day of the date, null when it does not exist.
 */
export function parseGregorianDate(value: string): TNullable<number> {
  const parts = parseDate(value);

  if (!parts) {
    return null;
  }

  const epochDay = toEpochDay(parts.year, parts.month, parts.day);
  const check = fromEpochDay(epochDay);
  const exists = check.year === parts.year && check.month === parts.month && check.day === parts.day;

  return exists ? epochDay : null;
}

/**
 * @description
 * Gets the index of a month, i.e. the number of months
 * elapsed since the beginning of year 0 of its calendar.
 *
 * @param year The year.
 * @param month The month, starting from 1.
 * @returns The index of the month.
 */
export function toMonthIndex(year: number, month: number): number {
  return year * 12 + (month - 1);
}

/**
 * @description
 * Gets the year and the month of a month index.
 *
 * @param index The month index.
 * @returns The year and the month.
 */
export function fromMonthIndex(index: number): Pick<TDateParts, "year" | "month"> {
  return {
    year: Math.floor(index / 12),
    month: (index % 12) + 1,
  };
}

/**
 * @description
 * Counts the days of a Gregorian month.
 *
 * @param year The Gregorian year.
 * @param month The Gregorian month, starting from 1.
 * @returns The number of days.
 */
export function getMonthLength(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * @description
 * Moves to another month.
 *
 * @param date The month to start from.
 * @param offset The number of months to move by, which may be negative.
 * @returns The year and the month.
 */
export function addMonths(date: Pick<TDateParts, "year" | "month">, offset: number): Pick<TDateParts, "year" | "month"> {
  return fromMonthIndex(toMonthIndex(date.year, date.month) + offset);
}

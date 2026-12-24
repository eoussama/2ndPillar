import type { TEvent } from "./event.type";
import type { TMonth } from "./month.type";

import type { TTarikh } from "./tarikh.type";



/**
 * @description
 * Summary of a month of the Islamic calendar.
 */
export type TCalendarMonthSummary = {

  /**
   * @description
   * Hijri year.
   */
  year: number;

  /**
   * @description
   * Hijri month.
   */
  month: TMonth;

  /**
   * @description
   * Number of days of the month (29 or 30).
   */
  length: number;

  /**
   * @description
   * Gregorian date of the first day of the month (YYYY-MM-DD).
   */
  start: string;

  /**
   * @description
   * Gregorian date of the last day of the month (YYYY-MM-DD).
   */
  end: string;

  /**
   * @description
   * Whether the start or the length of the month was calculated
   * rather than officially announced.
   */
  estimated: boolean;
};

/**
 * @description
 * A month of the Islamic calendar.
 */
export type TCalendarMonth = TCalendarMonthSummary & {

  /**
   * @description
   * Days of the month.
   */
  days: TTarikh[];

  /**
   * @description
   * Notable dates of the month.
   */
  events: TEvent[];
};

/**
 * @description
 * A year of the Islamic calendar.
 */
export type TCalendarYear = {

  /**
   * @description
   * Hijri year.
   */
  year: number;

  /**
   * @description
   * Number of days of the year.
   */
  length: number;

  /**
   * @description
   * Months of the year.
   */
  months: TCalendarMonthSummary[];
};

import type { TNullable } from "@eoussama/core";



/**
 * @description
 * A plain date (year, month, day), Hijri or Gregorian.
 */
export type TDateParts = {

  /**
   * @description
   * Year.
   */
  year: number;

  /**
   * @description
   * Month, starting from 1.
   */
  month: number;

  /**
   * @description
   * Day of the month, starting from 1.
   */
  day: number;
};

/**
 * @description
 * A Hijri date.
 */
export type THijriDate = TDateParts & {

  /**
   * @description
   * Whether the date was calculated rather than taken
   * from an officially announced month start.
   */
  estimated: boolean;
};

/**
 * @description
 * Officially announced start of a Hijri month (moon sighting).
 */
export type THijriAnchor = {

  /**
   * @description
   * Hijri year.
   */
  year: number;

  /**
   * @description
   * Hijri month, starting from 1.
   */
  month: number;

  /**
   * @description
   * Gregorian date of the first day of the month (YYYY-MM-DD).
   */
  start: string;

  /**
   * @description
   * Number of days of the month (29 or 30),
   * null when it is not known yet.
   */
  length: TNullable<number>;
};

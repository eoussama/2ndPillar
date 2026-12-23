import type { TDay } from "./day.type";

import type { TMonth } from "./month.type";



/**
 * @description
 * Tarikh (Hijri and Gregorian) for a specific date.
 */
export type TTarikhDetail = {

  /**
   * @description
   * The date as YYYY-MM-DD.
   */
  date: string;

  /**
   * @description
   * Year.
   */
  year: number;

  /**
   * @description
   * Month.
   */
  month: TMonth;

  /**
   * @description
   * Day of the month.
   */
  day: TDay;
};

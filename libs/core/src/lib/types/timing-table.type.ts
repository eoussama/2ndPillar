import type { TCity } from "./city.type";
import type { TMonth } from "./month.type";

import type { TPrayerTimes } from "./prayer-times.type";



/**
 * @description
 * Prayer times of a city for a specific date.
 */
export type TDayTimings = TPrayerTimes & {

  /**
   * @description
   * The city.
   */
  city: TCity;

  /**
   * @description
   * Time zone the times are expressed in.
   */
  timezone: string;
};

/**
 * @description
 * A Gregorian month there are prayer times for.
 */
export type TTimingMonth = {

  /**
   * @description
   * Gregorian year.
   */
  year: number;

  /**
   * @description
   * Gregorian month.
   */
  month: TMonth;
};

/**
 * @description
 * Prayer times of a city for a whole Gregorian month.
 */
export type TTimingTable = TTimingMonth & {

  /**
   * @description
   * The city.
   */
  city: TCity;

  /**
   * @description
   * Time zone the times are expressed in.
   */
  timezone: string;

  /**
   * @description
   * Prayer times of every day of the month.
   */
  days: TPrayerTimes[];
};

/**
 * @description
 * Prayer times of a city from a date to another.
 */
export type TTimingRange = {

  /**
   * @description
   * The city.
   */
  city: TCity;

  /**
   * @description
   * The first Gregorian date that was asked for.
   */
  from: string;

  /**
   * @description
   * The last Gregorian date that was asked for.
   */
  to: string;

  /**
   * @description
   * Prayer times of every day that is published, each in its own time zone.
   */
  days: Array<Omit<TDayTimings, "city">>;
};

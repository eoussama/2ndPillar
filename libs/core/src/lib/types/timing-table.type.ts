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

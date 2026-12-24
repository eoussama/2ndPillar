import type { TTarikh } from "./tarikh.type";

import type { TTimings } from "./timings.type";



/**
 * @description
 * Prayer times for a specific date.
 */
export type TPrayerTimes = {

  /**
   * @description
   * Tarikh (Hijri and Gregorian) for a specific date.
   */
  date: TTarikh;

  /**
   * @description
   * Time of the sunrise.
   */
  sunrise: string;

  /**
   * @description
   * Prayer timings.
   */
  prayers: TTimings;
};

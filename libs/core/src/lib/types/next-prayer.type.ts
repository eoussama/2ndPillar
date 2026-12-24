import type { TCity } from "./city.type";
import type { TTarikh } from "./tarikh.type";
import type { TTimings } from "./timings.type";
import type { TTranslation } from "./translation.type";



/**
 * @description
 * The next prayer of a city.
 */
export type TNextPrayer = {

  /**
   * @description
   * The city.
   */
  city: TCity;

  /**
   * @description
   * Time zone the time is expressed in.
   */
  timezone: string;

  /**
   * @description
   * Identifier of the prayer.
   */
  prayer: keyof TTimings;

  /**
   * @description
   * Name of the prayer.
   */
  name: TTranslation;

  /**
   * @description
   * Tarikh (Hijri and Gregorian) of the prayer.
   */
  date: TTarikh;

  /**
   * @description
   * Time of the prayer.
   */
  time: string;

  /**
   * @description
   * Unix timestamp (seconds) of the prayer.
   */
  timestamp: number;

  /**
   * @description
   * Number of seconds left until the prayer.
   */
  secondsLeft: number;
};

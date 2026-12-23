import type { TCity, TTimings } from "@2ndpillar/core";



/**
 * @description
 * Times of a day as published by the Ministry of Habous.
 */
export type THabousTimes = TTimings & {

  /**
   * @description
   * Time of the sunrise.
   */
  sunrise: string;
};

/**
 * @description
 * Times of a city for a whole month.
 */
export type THabousCity = Pick<TCity, "id" | "name"> & {

  /**
   * @description
   * Times of every day of the month, starting from the first one.
   */
  days: THabousTimes[];
};

/**
 * @description
 * Prayer times of a Gregorian month
 * as published by the Ministry of Habous.
 */
export type THabousMonth = {

  /**
   * @description
   * Gregorian year.
   */
  year: number;

  /**
   * @description
   * Gregorian month, starting from 1.
   */
  month: number;

  /**
   * @description
   * Time zone the times are expressed in.
   */
  timezone: string;

  /**
   * @description
   * Times of every city.
   */
  cities: THabousCity[];
};

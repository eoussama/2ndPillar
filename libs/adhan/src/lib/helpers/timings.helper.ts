import type { TPrayerTimes, TTarikh } from "@2ndpillar/core";

import type { THabousTimes } from "../types";



/**
 * @description
 * Gets the prayer times of a date.
 *
 * @param date The Tarikh (Hijri and Gregorian) of the date.
 * @param times The times of the date.
 * @returns The prayer times of the day.
 */
export function toPrayerTimes(date: TTarikh, times: THabousTimes): TPrayerTimes {
  const { sunrise, ...prayers } = times;

  return { date, sunrise, prayers };
}

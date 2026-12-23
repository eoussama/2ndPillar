import { TPrayerTimes, TTarikh } from '@eoussama/core';

import { THabousTimes } from '../types';

/**
 * @description
 * Gets the prayer times of a date.
 *
 * @param date The Tarikh (Hijri and Gregorian) of the date.
 * @param times The times of the date.
 */
export function toPrayerTimes(date: TTarikh, times: THabousTimes): TPrayerTimes {
  const { sunrise, ...prayers } = times;

  return { date, sunrise, prayers };
}

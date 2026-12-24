import type { TNullable } from "@eoussama/core";
import type { TDayTime, TDayTimings, TNextPrayer, TPrayerTimes } from "../types";
import { DAY_TIMES, FRIDAY, JUMUAH_NAME, PRAYER_NAMES } from "../consts";
import { SECONDS_PER_DAY } from "./date.helper";
import { toTimestamp } from "./time.helper";



/**
 * @description
 * Lists the prayers of a day and its sunrise, in order.
 *
 * @param day The prayer times of the day.
 * @returns The prayers and the sunrise, by the name they go by on that day.
 */
export function getDayTimes(day: TPrayerTimes): TDayTime[] {
  const times = { ...day.prayers, sunrise: day.sunrise };
  const isFriday = day.date.gregorian.day.weekDay === FRIDAY;

  return DAY_TIMES.map(id => ({
    id,
    name: id === "dhuhr" && isFriday ? JUMUAH_NAME : PRAYER_NAMES[id],
    time: times[id],
  }));
}

/**
 * @description
 * Finds the first prayer of a day that is still to come.
 *
 * @param day The prayer times of the day.
 * @param offset The offset of its time zone from UTC, in minutes.
 * @param now The current time, in seconds since the Unix epoch.
 * @returns The prayer, null when they all went by.
 */
export function findNextPrayer(day: TDayTimings, offset: number, now: number): TNullable<TNextPrayer> {
  const { city, timezone, date } = day;

  for (const { id: prayer, name, time } of getDayTimes(day)) {
    const timestamp = toTimestamp(date.timestamp / SECONDS_PER_DAY, time, offset);

    if (prayer !== "sunrise" && timestamp > now) {
      return { city, timezone, prayer, name, date, time, timestamp, secondsLeft: timestamp - now };
    }
  }

  return null;
}

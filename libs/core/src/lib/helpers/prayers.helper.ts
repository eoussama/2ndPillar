import type { TDayTime, TPrayerTimes } from "../types";
import { DAY_TIMES, FRIDAY, JUMUAH_NAME, PRAYER_NAMES } from "../consts";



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

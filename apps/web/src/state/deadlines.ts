import type { TDayTimings, TNextPrayer } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import { MS_PER_DAY, parseTimezone, SECONDS_PER_DAY } from "@2ndpillar/core";



/**
 * @description
 * How long a day that is already over is shown before it is loaded again, in milliseconds,
 * which is how long browsers reuse it for.
 */
const DAY_REUSE = 60_000;

/**
 * @description
 * How long before trying again to load what is missing, in milliseconds.
 */
export const RETRY_DELAY = 60_000;

/**
 * @description
 * When things happen according to the clock of the device, which may be off.
 */
export type TDeadlines = {

  /**
   * @description
   * How late the clock is, in milliseconds, which is negative when it is early.
   */
  drift: number;

  /**
   * @description
   * When the day is over.
   */
  day: number;

  /**
   * @description
   * When to load the times again.
   */
  reload: number;
};

/**
 * @description
 * The prayer times of the day, along with the city that was asked for and when they are outdated.
 */
export type TToday = {
  city: number;
  day: TDayTimings;
  next: TNullable<TNextPrayer>;
  deadlines: TDeadlines;

  /**
   * @description
   * Whether they were kept on the device, as the API is out of reach.
   */
  isKept?: boolean;
};

/**
 * @description
 * Gets the time in the city, whatever the one of the device is.
 *
 * @param today The prayer times of the day.
 * @param now The time of the device, in milliseconds.
 * @returns The number of milliseconds since midnight.
 */
export function getCityTime(today: TToday, now: number): number {
  const { day, deadlines } = today;

  return (now + deadlines.drift + (parseTimezone(day.timezone) ?? 0) * 60_000) % MS_PER_DAY;
}

/**
 * @description
 * Tells how long ago a time of the day was in the city.
 *
 * @param today The prayer times of the day.
 * @param now The time of the device, in milliseconds.
 * @param time The time (HH:MM).
 * @returns The number of minutes, negative when it is still to come.
 */
export function getMinutesSince(today: TToday, now: number, time: string): number {
  const [hours, minutes] = time.split(":").map(Number);

  return Math.floor(getCityTime(today, now) / 60_000) - hours * 60 - minutes;
}

/**
 * @description
 * Tells how long is left until a prayer, whatever the clock of the device says.
 *
 * @param today The prayer times of the day.
 * @param now The time of the device, in milliseconds.
 * @param prayer The prayer.
 * @returns The number of seconds, negative once its time has come.
 */
export function getTimeLeft(today: Pick<TToday, "deadlines">, now: number, prayer: Pick<TNextPrayer, "timestamp">): number {
  return prayer.timestamp - (now + today.deadlines.drift) / 1_000;
}

/**
 * @description
 * Finds the next prayer among the ones of the day.
 *
 * @param today The prayer times of the day.
 * @returns Its identifier, undefined when it is on the following day or not known.
 */
export function getNextId(today: Pick<TToday, "day" | "next">): TNextPrayer["prayer"] | undefined {
  const { day, next } = today;

  return next?.date.timestamp === day.date.timestamp ? next.prayer : undefined;
}

/**
 * @description
 * Gets when what was loaded is outdated.
 *
 * @param day The prayer times of the day.
 * @param next The next prayer, null when it is not known.
 * @param now The time of the device, in milliseconds.
 * @param known How late its clock was last known to be, in milliseconds.
 * @returns When it is.
 */
export function getDeadlines(day: Pick<TDayTimings, "date" | "timezone">, next: TNullable<Pick<TNextPrayer, "secondsLeft" | "timestamp">>, now: number, known = 0): TDeadlines {
  const midnight = day.date.timestamp + SECONDS_PER_DAY - (parseTimezone(day.timezone) ?? 0) * 60;

  // The next prayer is what tells the time apart from the one of the device.
  const drift = next ? (next.timestamp - next.secondsLeft) * 1_000 - now : known;

  const dayEnd = Math.max(midnight * 1_000 - drift, now + DAY_REUSE);
  const due = now + (next ? next.secondsLeft * 1_000 : RETRY_DELAY);

  return { drift, day: dayEnd, reload: Math.min(due, dayEnd) };
}

/**
 * @description
 * Keeps the times that are already on the page when they could not be loaded again,
 * as long as they are still right.
 *
 * @param last What was last loaded, undefined when nothing was.
 * @param city The city that is asked for.
 * @param now The time of the device, in milliseconds.
 * @returns What to keep, undefined when nothing is right anymore.
 */
export function keep(last: TToday | undefined, city: number, now: number): TToday | undefined {
  if (last?.city !== city || now >= last.deadlines.day) {
    return undefined;
  }

  return {
    ...last,
    next: last.next && getTimeLeft(last, now, last.next) > 0 ? last.next : null,
    deadlines: { ...last.deadlines, reload: now + RETRY_DELAY },
  };
}

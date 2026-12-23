import type { TDayTimings, TNextPrayer } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import { parseTimezone, SECONDS_PER_DAY } from "@2ndpillar/core";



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
   * When the next prayer is, null when it is not known.
   */
  prayer: TNullable<number>;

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
export type TToday = { city: number; day: TDayTimings; next: TNullable<TNextPrayer>; deadlines: TDeadlines };

/**
 * @description
 * Gets when what was loaded is outdated.
 *
 * @param day The prayer times of the day.
 * @param next The next prayer, null when it is not known.
 * @param now The time of the device, in milliseconds.
 * @returns When it is.
 */
export function getDeadlines(day: Pick<TDayTimings, "date" | "timezone">, next: TNullable<Pick<TNextPrayer, "secondsLeft" | "timestamp">>, now: number): TDeadlines {
  const midnight = day.date.timestamp + SECONDS_PER_DAY - (parseTimezone(day.timezone) ?? 0) * 60;

  // The next prayer tells how far off the clock of the device is.
  const current = next ? next.timestamp - next.secondsLeft : now / 1_000;

  const dayEnd = now + Math.max((midnight - current) * 1_000, DAY_REUSE);
  const prayer = next && now + next.secondsLeft * 1_000;

  return { prayer, day: dayEnd, reload: Math.min(prayer ?? now + RETRY_DELAY, dayEnd) };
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

  const { prayer } = last.deadlines;
  const isAhead = prayer !== null && now < prayer;

  return {
    ...last,
    next: isAhead ? last.next : null,
    deadlines: { ...last.deadlines, prayer: isAhead ? prayer : null, reload: now + RETRY_DELAY },
  };
}

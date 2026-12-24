import type { Accessor } from "solid-js";
import type { TToday } from "./deadlines";
import type { TQuery } from "./query";
import { tryCatch } from "@eoussama/core";
import { createEffect, createSignal, onSettled } from "solid-js";
import { api, isOutage } from "../api";
import { recallDay } from "../kept";
import { now } from "./clock";
import { getDeadlines, keep, RETRY_DELAY } from "./deadlines";
import { createQuery } from "./query";



/**
 * @description
 * The prayer times of the day, which keep themselves up to date.
 */
export type TTodayQuery = TQuery<TToday> & {

  /**
   * @description
   * How many days went by since the page was opened.
   */
  days: Accessor<number>;
};

/**
 * @description
 * Loads the prayer times of the day. The next prayer may be missing, such as after the last one of
 * a month when the following month is not published yet, which is no reason not to show them.
 * The ones that were kept on the device are shown when the API is out of reach.
 *
 * @param city The city.
 * @param drift How late the clock of the device was last known to be, in milliseconds.
 * @returns The prayer times.
 */
async function fetchToday(city: number, drift?: number): Promise<TToday> {
  const [[dayError, day], [nextError, next]] = await Promise.all([tryCatch(api.today(city)), tryCatch(api.next(city))]);

  // The day may still be there without a connection, as browsers keep it for a while.
  const error = dayError ?? nextError;
  const kept = error && isOutage(error) ? recallDay(city, Date.now() + (drift ?? 0)) : undefined;

  if (kept) {
    const deadlines = getDeadlines(kept.day, kept.next, Date.now(), drift);

    return { city, ...kept, isKept: true, deadlines: { ...deadlines, reload: Date.now() + RETRY_DELAY } };
  }

  if (!day) {
    throw error;
  }

  return { city, day, next, deadlines: getDeadlines(day, next, Date.now(), drift) };
}

/**
 * @description
 * Loads the prayer times of the day for a city, then again once the next prayer
 * or the day is not the right one anymore.
 *
 * @param city The city.
 * @returns The prayer times.
 */
export function createToday(city: Accessor<number>): TTodayQuery {
  const [days, setDays] = createSignal(0);

  let last: TToday | undefined;

  // When to load them again, which is never for as long as they are being loaded.
  let due = Number.POSITIVE_INFINITY;

  const query = createQuery(city, async (asked) => {
    due = Number.POSITIVE_INFINITY;

    const [error, loaded] = await tryCatch(fetchToday(asked, last?.deadlines.drift));
    const data = loaded ?? keep(last, asked, Date.now());

    if (!data) {
      throw error;
    }

    return data;
  });

  createEffect(() => ({ data: query.data(), error: query.error() }), ({ data, error }) => {
    if (error) {
      due = Date.now() + RETRY_DELAY;
    }

    if (!data) {
      return;
    }

    if (last && last.day.date.timestamp !== data.day.date.timestamp) {
      setDays(count => count + 1);
    }

    last = data;
    due = data.deadlines.reload;
  });

  createEffect(now, (time) => {
    if (time >= due) {
      query.reload();
    }
  });

  // The connection is back, which is no reason to load again what does not come from the device.
  onSettled(() => {
    const refresh = () => last?.isKept && query.reload();

    addEventListener("online", refresh);

    return () => removeEventListener("online", refresh);
  });

  return { ...query, days };
}

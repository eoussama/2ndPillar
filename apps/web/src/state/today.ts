import type { Accessor } from "solid-js";
import type { TToday } from "./deadlines";
import { tryCatch } from "@eoussama/core";
import { createEffect, createMemo, createSignal } from "solid-js";
import { api } from "../api";
import { now } from "./clock";
import { getDeadlines, keep, RETRY_DELAY } from "./deadlines";



/**
 * @description
 * The prayer times of the day, which keep themselves up to date.
 */
export type TTodayQuery = {

  /**
   * @description
   * The times, undefined until they are loaded and once they could not be.
   */
  data: Accessor<TToday | undefined>;

  /**
   * @description
   * Whether they could not be loaded.
   */
  failed: Accessor<boolean>;

  /**
   * @description
   * How many days went by since the page was opened.
   */
  days: Accessor<number>;

  /**
   * @description
   * Loads them again.
   */
  retry: () => void;
};

/**
 * @description
 * Loads the prayer times of the day. The next prayer may be missing, such as after the last one of
 * a month when the following month is not published yet, which is no reason not to show them.
 *
 * @param city The city.
 * @returns The prayer times.
 */
async function fetchToday(city: number): Promise<TToday> {
  const [day, [, next]] = await Promise.all([api.today(city), tryCatch(api.next(city))]);

  return { city, day, next, deadlines: getDeadlines(day, next, Date.now()) };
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
  const [state, setState] = createSignal<{ data?: TToday; failed: boolean }>({ failed: false });
  const [days, setDays] = createSignal(0);
  const current = createMemo(city);

  let asked = 0;
  let latest = 0;
  let last: TToday | undefined;
  let reload = Number.POSITIVE_INFINITY;

  const load = async (): Promise<void> => {
    const attempt = ++latest;

    reload = Number.POSITIVE_INFINITY;

    const [error, loaded] = await tryCatch(fetchToday(asked));

    if (attempt !== latest) {
      return;
    }

    const data = error ? keep(last, asked, Date.now()) : loaded as TToday;

    if (!data) {
      reload = Date.now() + RETRY_DELAY;
      setState({ failed: true });

      return;
    }

    if (last && last.day.date.timestamp !== data.day.date.timestamp) {
      setDays(count => count + 1);
    }

    last = data;
    reload = data.deadlines.reload;
    setState({ data, failed: false });
  };

  // The failure goes away until the next attempt is over, which would go unnoticed otherwise.
  const retry = (): void => {
    setState({ failed: false });
    void load();
  };

  createEffect(current, (id) => {
    asked = id;
    void load();
  });

  createEffect(now, (time) => {
    if (time >= reload) {
      void load();
    }
  });

  return { data: () => state().data, failed: () => state().failed, days, retry };
}

import type { TNullable } from "@eoussama/core";
import type { Accessor } from "solid-js";
import type { TTodayQuery } from "./today";
import { fromMonthIndex, toMonthIndex } from "@2ndpillar/core";
import { api } from "../api";
import { createQuery } from "./query";



/**
 * @description
 * Tells what the months to load ahead depend on. They are loaded again every day, as they may be
 * corrected.
 *
 * @param city The city.
 * @param today The prayer times of the day.
 * @returns The city and the index of the current month, null when the API is out of reach.
 */
function createSource(city: Accessor<number>, today: TTodayQuery): Accessor<TNullable<{ city: number; days: number; month: number }>> {
  return () => {
    const data = today.data();

    if (!data || data.isKept) {
      return null;
    }

    const { year, month } = data.day.date.gregorian;

    return { city: city(), days: today.days(), month: toMonthIndex(year, month.number) };
  };
}

/**
 * @description
 * Loads the prayer times of the following month as soon as they are published, for them to be on
 * the device by the time it starts, whether or not there is a connection by then.
 *
 * @param city The city.
 * @param today The prayer times of the day.
 */
export function createAhead(city: Accessor<number>, today: TTodayQuery): void {
  createQuery(createSource(city, today), async ({ city, month: current }) => {
    const months = await api.months(city);

    return months.some(({ year, month }) => toMonthIndex(year, month.number) === current + 1) && api.month(city, fromMonthIndex(current + 1));
  });
}

/**
 * @description
 * Loads the prayer times of the month, then of the following one, for what only shows the ones of
 * the day to go on without a connection.
 *
 * @param city The city.
 * @param today The prayer times of the day.
 */
export function createStock(city: Accessor<number>, today: TTodayQuery): void {
  createQuery(createSource(city, today), async ({ city, month }) => api.month(city, fromMonthIndex(month)));
  createAhead(city, today);
}

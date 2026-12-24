import type { Accessor } from "solid-js";
import type { TTodayQuery } from "./today";
import { fromMonthIndex, toMonthIndex } from "@2ndpillar/core";
import { api } from "../api";
import { createQuery } from "./query";



/**
 * @description
 * Loads the prayer times of the following month as soon as they are published, for them to be on
 * the device by the time it starts, whether or not there is a connection by then.
 *
 * @param city The city.
 * @param today The prayer times of the day.
 */
export function createAhead(city: Accessor<number>, today: TTodayQuery): void {
  createQuery(() => {
    const data = today.data();

    if (!data || data.isKept) {
      return null;
    }

    const { year, month } = data.day.date.gregorian;

    return { city: city(), days: today.days(), next: toMonthIndex(year, month.number) + 1 };
  }, async ({ city, next }) => {
    const months = await api.months();

    return months.some(({ year, month }) => toMonthIndex(year, month.number) === next) && api.month(city, fromMonthIndex(next));
  });
}

/**
 * @description
 * Loads the prayer times of the month, then of the following one, for what only shows the ones of
 * the day to go on without a connection. They are loaded again every day, as they may be corrected.
 *
 * @param city The city.
 * @param today The prayer times of the day.
 */
export function createStock(city: Accessor<number>, today: TTodayQuery): void {
  createQuery(() => {
    const data = today.data();

    if (!data || data.isKept) {
      return null;
    }

    const { year, month } = data.day.date.gregorian;

    return { city: city(), days: today.days(), month: { year, month: month.number } };
  }, async ({ city, month }) => api.month(city, month));

  createAhead(city, today);
}

import type { TDayTimings, TPrayerTimes } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import type { Accessor } from "solid-js";
import type { TToday } from "./deadlines";
import type { TQuery } from "./query";
import type { TTodayQuery } from "./today";
import { fromEpochDay, fromMonthIndex, parseTimezone, SECONDS_PER_DAY, toMonthIndex, toTimestamp } from "@2ndpillar/core";
import { tryCatch } from "@eoussama/core";
import { api } from "../api";
import { createQuery } from "./query";



/**
 * @description
 * How long before it starts Ramadan shows up on the page, in days: from Rajab on.
 */
const NOTICE = 60;

/**
 * @description
 * The Ramadan that is on, or about to be.
 */
export type TRamadan = {

  /**
   * @description
   * When it starts.
   */
  start: TPrayerTimes["date"];

  /**
   * @description
   * When it is over, which is the day of the Eid.
   */
  end: TPrayerTimes["date"];

  /**
   * @description
   * How many days are left until it starts, negative once it did.
   */
  daysLeft: number;

  /**
   * @description
   * The days whose times are published, which may only be the first ones, or none. Each has its
   * own time zone, as the clocks of Morocco change around Ramadan.
   */
  days: TDayTimings[];
};

/**
 * @description
 * What the fast is waiting for: to start with the Fajr, or to be broken with the Maghrib.
 */
export type TFast = {
  kind: "suhoor" | "iftar";

  /**
   * @description
   * When it is (HH:MM).
   */
  time: string;

  /**
   * @description
   * How long is left until then, in seconds.
   */
  left: number;
};

/**
 * @description
 * Loads the days of Ramadan whose times are published. The ministry publishes them a month
 * at a time, while Ramadan is over two of them. There are none for a city that has nothing on the
 * device, without a connection: when Ramadan starts is worth telling anyway.
 *
 * @param city The city.
 * @param start The first day, as a number of days since 1970-01-01.
 * @param end The day after the last one.
 * @returns The days.
 */
async function fetchDays(city: number, start: number, end: number): Promise<TDayTimings[]> {
  const [first, last] = [start, end - 1].map(fromEpochDay).map(({ year, month }) => toMonthIndex(year, month));
  const [, published] = await tryCatch(api.months(city));
  const months = (published ?? []).map(({ year, month }) => toMonthIndex(year, month.number)).filter(index => index >= first && index <= last);
  const tables = await Promise.all(months.map(async index => api.month(city, fromMonthIndex(index))));

  return tables
    .flatMap(({ city, timezone, days }) => days.map(day => ({ city, timezone, ...day })))
    .filter(({ date }) => date.timestamp >= start * SECONDS_PER_DAY && date.timestamp < end * SECONDS_PER_DAY);
}

/**
 * @description
 * Loads the Ramadan that is on, or about to be.
 *
 * @param city The city.
 * @returns Ramadan, null for most of the year.
 */
async function fetchRamadan(city: number): Promise<TNullable<TRamadan>> {
  const events = await api.events();
  const [ramadan, eid] = ["ramadan", "eid-al-fitr"].map(id => events.find(event => event.id === id));

  if (!ramadan || !eid || ramadan.daysLeft > NOTICE || eid.daysLeft <= 0) {
    return null;
  }

  return {
    start: ramadan.date,
    end: eid.date,
    daysLeft: ramadan.daysLeft,
    days: await fetchDays(city, ramadan.date.timestamp / SECONDS_PER_DAY, eid.date.timestamp / SECONDS_PER_DAY),
  };
}

/**
 * @description
 * Loads Ramadan for a city, then again each time the day changes.
 *
 * @param city The city.
 * @param today The prayer times of the day.
 * @returns Ramadan.
 */
export function createRamadan(city: Accessor<number>, today: TTodayQuery): TQuery<TNullable<TRamadan>> {
  return createQuery(() => ({ city: city(), days: today.days() }), async source => fetchRamadan(source.city));
}

/**
 * @description
 * Gets what the fast is waiting for. The night belongs to the day that follows it: the one before
 * Ramadan counts, unlike the one before the Eid.
 *
 * @param ramadan Ramadan.
 * @param today The prayer times of the day.
 * @param now The time of the device, in milliseconds.
 * @returns What it is waiting for, null when nobody has to fast or when the time is not published.
 */
export function getFast(ramadan: TRamadan, today: TToday, now: number): TNullable<TFast> {
  const { day, deadlines } = today;
  const clock = (now + deadlines.drift) / 1_000;
  const tomorrow = ramadan.days.find(({ date }) => date.timestamp === day.date.timestamp + SECONDS_PER_DAY);

  const [soonest] = [
    { kind: "suhoor" as const, target: day, time: day.prayers.fajr },
    { kind: "iftar" as const, target: day, time: day.prayers.maghrib },
    ...tomorrow ? [{ kind: "suhoor" as const, target: tomorrow, time: tomorrow.prayers.fajr }] : [],
  ]
    .map(({ kind, target: { date, timezone }, time }) => ({
      kind,
      time,
      left: toTimestamp(date.timestamp / SECONDS_PER_DAY, time, parseTimezone(timezone) ?? 0) - clock,
      isFasting: date.timestamp >= ramadan.start.timestamp && date.timestamp < ramadan.end.timestamp,
    }))
    .filter(({ left }) => left > 0);

  return soonest?.isFasting ? soonest : null;
}

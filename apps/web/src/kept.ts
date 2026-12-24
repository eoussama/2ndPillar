import type { TDayTimings, TEvent, TNextPrayer, TQibla, TTimingMonth, TTimingTable } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import { findNextPrayer, fromEpochDay, getToday, parseTimezone, SECONDS_PER_DAY, toMonthIndex } from "@2ndpillar/core";



const KEY = "2ndpillar:kept";

/**
 * @description
 * How many of each are kept, the oldest ones making room for the latest.
 */
const ROOM = 6;

/**
 * @description
 * What was loaded lately, for the page to do without a connection. It never leaves the device.
 */
type TKept = { tables: TTimingTable[]; events: TEvent[][]; qiblas: TQibla[] };

/**
 * @description
 * Reads what was kept.
 *
 * @returns What was, which may be nothing.
 */
function read(): TKept {
  const nothing: TKept = { tables: [], events: [], qiblas: [] };

  try {
    return { ...nothing, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  }
  catch {
    // The storage is blocked or was tampered with.
    return nothing;
  }
}

/**
 * @description
 * Saves what is kept.
 *
 * @param changes What changed.
 */
function save(changes: Partial<TKept>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), ...changes }));
  }
  catch {
    // The page needs a connection, as it would without this.
  }
}

/**
 * @description
 * Adds something to what is kept, in the place of what it is a newer version of.
 *
 * @param items What is kept.
 * @param item What to add.
 * @param identify Tells what something is about.
 * @returns What to keep.
 */
function add<T>(items: T[], item: T, identify: (item: T) => string): T[] {
  return [item, ...items.filter(other => identify(other) !== identify(item))].slice(0, ROOM);
}

const getIndex = ({ year, month }: TTimingMonth) => toMonthIndex(year, month.number);

/**
 * @description
 * Gets the current month, according to the device.
 *
 * @returns The index of the month.
 */
export function getThisMonth(): number {
  const { year, month } = fromEpochDay(getToday());

  return toMonthIndex(year, month);
}

/**
 * @description
 * Keeps the prayer times of a month, unless it is long over. The previous one may still be of use:
 * Ramadan is over two of them.
 *
 * @param table The prayer times.
 */
export function keepTable(table: TTimingTable): void {
  const isOver = (other: TTimingMonth) => getIndex(other) < getThisMonth() - 1;

  if (!isOver(table)) {
    save({ tables: add(read().tables.filter(other => !isOver(other)), table, other => `${other.city.id} ${getIndex(other)}`) });
  }
}

/**
 * @description
 * Keeps the notable dates of a year.
 *
 * @param events The dates.
 */
export function keepEvents(events: TEvent[]): void {
  if (events.length > 0) {
    save({ events: add(read().events, events, ([first]) => String(first.date.hijri.year)) });
  }
}

/**
 * @description
 * Keeps the direction of the Qibla from a city.
 *
 * @param qibla The direction.
 */
export function keepQibla(qibla: TQibla): void {
  save({ qiblas: add(read().qiblas, qibla, ({ city }) => String(city?.id)) });
}

/**
 * @description
 * Recalls the prayer times of a month.
 *
 * @param city The city.
 * @param index The month, the current one by default.
 * @returns The prayer times, undefined when they were not kept.
 */
export function recallTable(city: number, index = getThisMonth()): TTimingTable | undefined {
  return read().tables.find(table => table.city.id === city && getIndex(table) === index);
}

/**
 * @description
 * Recalls which months of a city were kept.
 *
 * @param city The city.
 * @returns The months, from the oldest to the latest, undefined when none was.
 */
export function recallMonths(city: number): TTimingMonth[] | undefined {
  const months = read().tables.filter(table => table.city.id === city).map(({ year, month }) => ({ year, month }));

  return months.length > 0 ? months.sort((a, b) => getIndex(a) - getIndex(b)) : undefined;
}

/**
 * @description
 * Recalls the prayer times of the day, and works out the next prayer from them.
 *
 * @param city The city.
 * @param now The time, in milliseconds since the Unix epoch.
 * @returns The prayer times and the next prayer, undefined when they were not kept.
 */
export function recallDay(city: number, now: number): { day: TDayTimings; next: TNullable<TNextPrayer> } | undefined {
  const tables = read().tables.filter(table => table.city.id === city);
  const days = tables.flatMap(({ city, timezone, days }) => days.map(day => ({ city, timezone, ...day })));

  const find = (ahead: number) => days.find(({ date, timezone }) => date.timestamp / SECONDS_PER_DAY === getToday(parseTimezone(timezone) ?? 0, now) + ahead);
  const [day, tomorrow] = [find(0), find(1)];

  if (!day) {
    return undefined;
  }

  const findNext = (of: TDayTimings) => findNextPrayer(of, parseTimezone(of.timezone) ?? 0, now / 1_000);

  return { day, next: findNext(day) ?? (tomorrow ? findNext(tomorrow) : null) };
}

/**
 * @description
 * Recalls the notable dates of a year, and how far each of them is by now.
 *
 * @param year The Hijri year, the first one that is not over by default.
 * @returns The dates, undefined when they were not kept.
 */
export function recallEvents(year?: number): TEvent[] | undefined {
  const today = getToday();

  const years = read().events.map(events => events.map(event => ({ ...event, daysLeft: event.date.timestamp / SECONDS_PER_DAY - today })));

  years.sort(([a], [b]) => a.date.timestamp - b.date.timestamp);

  return years.find(events => year === undefined ? events.at(-1)!.daysLeft >= 0 : events[0].date.hijri.year === year);
}

/**
 * @description
 * Recalls the direction of the Qibla from a city.
 *
 * @param city The city.
 * @returns The direction, undefined when it was not kept.
 */
export function recallQibla(city: number): TQibla | undefined {
  return read().qiblas.find(qibla => qibla.city?.id === city);
}

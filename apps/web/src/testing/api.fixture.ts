import type { TCity, TDayTimings, THijriAnchor, TNextPrayer, TPrayerTimes, TTimingTable } from "@2ndpillar/core";
import { toCity, toPrayerTimes } from "@2ndpillar/adhan";
import {
  Calendar,
  fromEpochDay,
  getDayTimes,
  getDistance,
  getEvents,
  getMonthLength,
  getQibla,
  getToday,
  HijriCalendar,
  KAABA,
  MS_PER_DAY,
  parseDate,
  parseGregorianDate,
  toEpochDay,
  toGregorianMonth,
  toTarikh,
  toTimestamp,
} from "@2ndpillar/core";
import { vi } from "vitest";



/**
 * @description
 * When the tests take place: Wednesday, 2026-12-23 (13 Rajab 1448) at 10:30 in Morocco.
 */
export const NOW = Date.UTC(2026, 11, 23, 10, 30);

/**
 * @description
 * The prayer times of every day, wherever it is.
 */
export const TIMES = { fajr: "05:50", sunrise: "07:20", dhuhr: "12:30", asr: "15:10", maghrib: "17:30", isha: "18:50" };

const ANCHORS: THijriAnchor[] = [
  { year: 1448, month: 6, start: "2026-11-11", length: 30 },
  { year: 1448, month: 7, start: "2026-12-11", length: null },
];

const calendar = new HijriCalendar(ANCHORS);

/**
 * @description
 * The cities, the last one being one whose coordinates are not known.
 */
export const CITIES: TCity[] = [[1, "الرباط"], [14, "طنجة"], [58, "الدار البيضاء"], [9999, "مدينة"]].map(([id, name]) => toCity({ id: Number(id), name: String(name) }));

/**
 * @description
 * What answers a request.
 */
type TAnswer = (params: URLSearchParams) => unknown;

/**
 * @description
 * What the API refuses a request with.
 */
export class Refusal {
  // #region Constructor

  /**
   * @description
   * Refuses a request.
   *
   * @param status The status of the response.
   * @param message Why.
   */
  constructor(readonly status: number, readonly message = "Nope") { }

  // #endregion
}

/**
 * @description
 * Stands for the API: it answers just like it, from the same code.
 */
export class FakeApi {
  // #region Properties

  /**
   * @description
   * The requests it got, without what they all start with.
   */
  readonly requests: string[] = [];

  /**
   * @description
   * How far its clock is from the one of the device, in milliseconds.
   */
  drift = 0;

  /**
   * @description
   * The time zone the prayer times are in.
   */
  timezone = "GMT";

  /**
   * @description
   * The months it has.
   */
  months = [[2025, 11], [2026, 10], [2026, 11], [2026, 12]];

  /**
   * @description
   * What it answers to each route.
   */
  private readonly routes: Record<string, TAnswer> = {
    "timings": params => this.getDay(params),
    "timings/next": params => this.getNext(params),
    "timings/cities": () => CITIES,
    "timings/months": () => this.months.map(([year, month]) => ({ year, month: toGregorianMonth(month) })),
    "timings/month": params => this.getMonth(params),
    "date/events": params => getEvents(calendar, Number(params.get("year") ?? 1448), this.today),
    "date/convert": params => this.convert(params),
    "qibla": params => this.getQibla(params),
  };

  // #endregion

  // #region Accessors

  /**
   * @description
   * The current date, as a number of days since 1970-01-01.
   *
   * @returns The date.
   */
  get today(): number {
    return getToday(0, Date.now() + this.drift);
  }

  // #endregion

  // #region Methods

  /**
   * @description
   * Makes the page send its requests to it.
   *
   * @returns Itself.
   */
  install(): this {
    vi.stubGlobal("fetch", async (url: URL) => this.answer(new URL(url)));

    return this;
  }

  /**
   * @description
   * Changes what it answers to a route.
   *
   * @param path The path of the route.
   * @param answer What it answers, which may take time.
   * @returns What puts it back as it was.
   */
  on(path: string, answer: TAnswer): () => void {
    const original = this.routes[path];

    this.routes[path] = answer;

    return () => {
      this.routes[path] = original;
    };
  }

  /**
   * @description
   * Refuses the requests to a route.
   *
   * @param path The path of the route.
   * @param status The HTTP status, 0 for it not to be reached at all.
   * @returns What puts it back as it was.
   */
  refuse(path: string, status = 0): () => void {
    return this.on(path, () => {
      throw status ? new Refusal(status) : new TypeError("Failed to fetch");
    });
  }

  /**
   * @description
   * Only answers to a route once it is told to.
   *
   * @param path The path of the route.
   * @returns What makes it answer the oldest request that is waiting.
   */
  hold(path: string): () => void {
    const original = this.routes[path];
    const waiting: Array<() => void> = [];

    this.routes[path] = async (params) => {
      await new Promise<void>(resolve => waiting.push(resolve));

      return original(params);
    };

    return () => waiting.shift()?.();
  }

  /**
   * @description
   * Gets the prayer times of a date.
   *
   * @param epochDay The date, as a number of days since 1970-01-01.
   * @returns The prayer times.
   */
  getTimes(epochDay: number): TPrayerTimes {
    return toPrayerTimes(toTarikh(calendar, epochDay), TIMES);
  }

  /**
   * @description
   * Answers a request.
   *
   * @param url Its address.
   * @returns The response.
   */
  private async answer(url: URL): Promise<Response> {
    const path = url.pathname.replace("/api/v1/", "");

    this.requests.push(`${path}${url.search}`);

    try {
      return Response.json({ success: true, error: null, result: await this.routes[path](url.searchParams) });
    }
    catch (error) {
      if (error instanceof Refusal) {
        const { status, message } = error;

        return Response.json({ success: false, error: { status, code: "", message, details: [] }, result: null }, { status });
      }

      throw error;
    }
  }

  private findCity(params: URLSearchParams): TCity {
    return CITIES.find(({ id }) => id === Number(params.get("city")))!;
  }

  private getDay(params: URLSearchParams): TDayTimings {
    return { city: this.findCity(params), timezone: this.timezone, ...this.getTimes(this.today) };
  }

  private getNext(params: URLSearchParams): TNextPrayer {
    const now = Math.floor((Date.now() + this.drift) / 1_000);

    const [next] = [this.today, this.today + 1].flatMap((epochDay) => {
      const day = this.getTimes(epochDay);

      return getDayTimes(day).map(({ id, name, time }) => ({ prayer: id, name, date: day.date, time, timestamp: toTimestamp(epochDay, time) }));
    }).filter(({ prayer, timestamp }) => prayer !== "sunrise" && timestamp > now);

    return { city: this.findCity(params), timezone: this.timezone, ...next, secondsLeft: next.timestamp - now } as TNextPrayer;
  }

  private getMonth(params: URLSearchParams): TTimingTable {
    const today = fromEpochDay(this.today);
    const [year, month] = [Number(params.get("year") ?? today.year), Number(params.get("month") ?? today.month)];

    if (!this.months.some(([y, m]) => y === year && m === month)) {
      throw new Refusal(404);
    }

    return {
      city: this.findCity(params),
      timezone: this.timezone,
      year,
      month: toGregorianMonth(month),
      days: Array.from({ length: getMonthLength(year, month) }, (_, index) => this.getTimes(toEpochDay(year, month, index + 1))),
    };
  }

  private convert(params: URLSearchParams) {
    const [date, from] = [params.get("date")!, params.get("from")];
    const parts = parseDate(date);

    try {
      const epochDay = from === Calendar.Hijri ? parts && calendar.toEpochDay(parts) : parseGregorianDate(date);

      if (epochDay !== null) {
        return toTarikh(calendar, epochDay);
      }
    }
    catch {
      // Refused below.
    }

    throw new Refusal(400);
  }

  private getQibla(params: URLSearchParams) {
    const city = this.findCity(params);

    if (!city.coordinates) {
      throw new Refusal(404);
    }

    return {
      city,
      coordinates: city.coordinates,
      direction: Math.round(getQibla(city.coordinates) * 100) / 100,
      distance: Math.round(getDistance(city.coordinates, KAABA)),
    };
  }

  // #endregion
}

/**
 * @description
 * Gets a time on the day the tests take place, or another one.
 *
 * @param hour The hour.
 * @param minute The minutes.
 * @param days The number of days after it.
 * @returns The time, in milliseconds since the Unix epoch.
 */
export function at(hour: number, minute = 0, days = 0): number {
  return Date.UTC(2026, 11, 23, hour, minute) + days * MS_PER_DAY;
}

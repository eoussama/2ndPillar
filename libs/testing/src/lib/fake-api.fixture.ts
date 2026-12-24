import type { TCity, TDayTimings, THijriAnchor, TNextPrayer, TPrayerTimes, TQibla, TTarikh, TTimingTable } from "@2ndpillar/core";
import { toCity, toPrayerTimes } from "@2ndpillar/adhan";
import {
  Calendar,
  findNextPrayer,
  fromEpochDay,
  getEvents,
  getMonthLength,
  getToday,
  HijriCalendar,
  MS_PER_DAY,
  parseDate,
  parseGregorianDate,
  parseTimezone,
  toEpochDay,
  toGregorianMonth,
  toQibla,
  toTarikh,
} from "@2ndpillar/core";
import { isDefined } from "@eoussama/core";



/**
 * @description
 * When the tests take place: Wednesday, 2026-12-23 (13 Rajab 1448) at 10:30 in Morocco.
 */
export const NOW = at(10, 30);

/**
 * @description
 * The prayer times of every day, wherever it is.
 */
const TIMES = { fajr: "05:50", sunrise: "07:20", dhuhr: "12:30", asr: "15:10", maghrib: "17:30", isha: "18:50" };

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
class Refusal {
  // #region Constructor

  constructor(readonly status: number) { }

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
    "date/events": params => getEvents(calendar, Number(params.get("year") ?? calendar.toHijri(this.today).year), this.today),
    "date/convert": params => this.convert(params),
    "qibla": params => this.getQibla(params),
  };

  // #endregion

  // #region Constructor

  /**
   * @description
   * Creates an API.
   *
   * @param clock Gets the time of the device, in milliseconds since the Unix epoch.
   */
  constructor(private readonly clock = () => Date.now()) { }

  // #endregion

  // #region Accessors

  /**
   * @description
   * The current date, as a number of days since 1970-01-01.
   *
   * @returns The date.
   */
  get today(): number {
    return getToday(0, this.clock() + this.drift);
  }

  // #endregion

  // #region Methods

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
  async answer(url: URL): Promise<Response> {
    const path = url.pathname.replace("/api/v1/", "");

    this.requests.push(`${path}${url.search}`);

    try {
      return Response.json({ success: true, error: null, result: await this.routes[path](url.searchParams) });
    }
    catch (error) {
      if (error instanceof Refusal) {
        const { status } = error;

        return Response.json({ success: false, error: { status, code: "", message: "Nope", details: [] }, result: null }, { status });
      }

      throw error;
    }
  }

  private findCity(params: URLSearchParams): TCity {
    const city = CITIES.find(({ id }) => id === Number(params.get("city")));

    if (!city) {
      throw new Refusal(404);
    }

    return city;
  }

  private getDay(params: URLSearchParams): TDayTimings {
    return { city: this.findCity(params), timezone: this.timezone, ...this.getTimes(this.today) };
  }

  private getNext(params: URLSearchParams): TNextPrayer {
    const now = Math.floor((this.clock() + this.drift) / 1_000);

    const [next] = [this.today, this.today + 1]
      .map(epochDay => findNextPrayer({ ...this.getDay(params), ...this.getTimes(epochDay) }, parseTimezone(this.timezone) ?? 0, now))
      .filter(isDefined);

    return next;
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

  private convert(params: URLSearchParams): TTarikh {
    const [date, from] = [params.get("date")!, params.get("from")];
    const parts = parseDate(date);

    try {
      const epochDay = from === Calendar.Hijri ? parts && calendar.toEpochDay(parts) : parseGregorianDate(date);
      const tarikh = epochDay !== null && toTarikh(calendar, epochDay);

      if (tarikh && HijriCalendar.isSupported(tarikh.hijri.year)) {
        return tarikh;
      }
    }
    catch {
      // Refused below.
    }

    throw new Refusal(400);
  }

  private getQibla(params: URLSearchParams): TQibla {
    const city = this.findCity(params);

    if (!city.coordinates) {
      throw new Refusal(404);
    }

    return toQibla(city.coordinates, city);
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

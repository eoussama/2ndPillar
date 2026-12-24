import type { THabousCity, THabousMonth } from "@2ndpillar/adhan";
import type { HijriCalendar, TCity, TCityDistance, TCoordinates, TDayTimings, TNextPrayer, TTimingMonth, TTimingRange, TTimingTable } from "@2ndpillar/core";
import { findCity, HABOUS_DEFAULT_CITY, searchCities, sortCitiesByDistance, toCity, toPrayerTimes } from "@2ndpillar/adhan";
import {
  addMonths,
  findNextPrayer,
  formatDate,
  fromEpochDay,
  parseTimezone,
  SECONDS_PER_DAY,
  toEpochDay,
  toGregorianMonth,
  toMonthIndex,
  toTarikh,
} from "@2ndpillar/core";
import { isDefined, tryCatch } from "@eoussama/core";
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { settings } from "../../core";
import { DateService } from "../date";
import { HabousService } from "../habous";
import { RANGE_DAYS, RANGE_MAX_DAYS } from "./dto";



/**
 * @description
 * Gets the prayer times of the cities of Morocco.
 */
@Injectable()
export class TimingsService {
  // #region Constructor

  constructor(
    private readonly dateService: DateService,
    private readonly habousService: HabousService,
  ) { }

  // #endregion

  // #region Methods

  /**
   * @description
   * Lists the cities prayer times are published for.
   *
   * @param query Only lists the cities whose name contains this text, in any language.
   * @param near Sorts the cities from the nearest to the farthest of this position.
   * @returns The cities, along with their distance when there is a position.
   */
  async getCities(query?: string, near?: TCoordinates): Promise<Array<TCity | TCityDistance>> {
    const { cities } = await this.getLatestMonth();
    const found = query ? searchCities(cities.map(toCity), query) : cities.map(toCity);

    return near ? sortCitiesByDistance(found, near) : found;
  }

  /**
   * @description
   * Gets a city.
   *
   * @param id The identifier of the city.
   * @returns The city.
   * @throws {NotFoundException} When the city does not exist.
   */
  async getCity(id: number): Promise<TCity> {
    return toCity(this.findCity(await this.getLatestMonth(), id));
  }

  /**
   * @description
   * Gets the prayer times of a city for a date.
   *
   * @param id The identifier of the city.
   * @param date The Gregorian date (YYYY-MM-DD), defaults to the current date in Morocco.
   * @returns The prayer times of the day.
   * @throws {NotFoundException} When the city does not exist or the date is not published.
   */
  async getDay(id: number = HABOUS_DEFAULT_CITY, date?: string): Promise<TDayTimings> {
    return this.getPublishedDay(id, this.dateService.parse(date));
  }

  /**
   * @description
   * Gets the next prayer of a city, which is the
   * Fajr of the following day once the Isha has passed.
   *
   * @param id The identifier of the city.
   * @returns The next prayer.
   * @throws {NotFoundException} When the city does not exist or the date is not published.
   */
  async getNext(id: number = HABOUS_DEFAULT_CITY): Promise<TNextPrayer> {
    const now = Math.floor(Date.now() / 1000);
    const today = this.dateService.getToday();

    for (const epochDay of [today, today + 1]) {
      const day = await this.getPublishedDay(id, epochDay);
      const next = findNextPrayer(day, this.getOffset(day.timezone), now);

      if (next) {
        return next;
      }
    }

    throw new NotFoundException("The next prayer is not published yet");
  }

  /**
   * @description
   * Lists the Gregorian months there are prayer times for.
   *
   * @returns The months, from the oldest to the latest.
   */
  getMonths(): TTimingMonth[] {
    return this.habousService.getMonths().map(({ year, month }) => ({ year, month: toGregorianMonth(month) }));
  }

  /**
   * @description
   * Gets the prayer times of a city for a whole Gregorian month.
   *
   * @param id The identifier of the city.
   * @param year The Gregorian year, defaults to the current one.
   * @param month The Gregorian month, defaults to the current one.
   * @returns The prayer times of every day of the month.
   * @throws {NotFoundException} When the city does not exist or the month is not published.
   */
  async getMonth(id: number = HABOUS_DEFAULT_CITY, year?: number, month?: number): Promise<TTimingTable> {
    const today = fromEpochDay(this.dateService.getToday());
    const target = { year: year ?? today.year, month: month ?? today.month };
    const [data, calendar] = await Promise.all([
      this.getPublishedMonth(target.year, target.month),
      this.dateService.getCalendar(),
    ]);

    return this.toTable(data, calendar, id);
  }

  /**
   * @description
   * Gets the prayer times of a city from a date to another. The days that are not published, or
   * that cannot be loaded, are left out as long as there are others.
   *
   * @param id The identifier of the city.
   * @param from The first Gregorian date (YYYY-MM-DD), defaults to the current date in Morocco.
   * @param to The last Gregorian date (YYYY-MM-DD), defaults to a week in total.
   * @returns The prayer times of every day.
   * @throws {BadRequestException} When the dates are the wrong way around, or too far apart.
   * @throws {NotFoundException} When the city does not exist or none of the days is published.
   */
  async getRange(id: number = HABOUS_DEFAULT_CITY, from?: string, to?: string): Promise<TTimingRange> {
    const first = this.dateService.parse(from);
    const last = to === undefined ? first + RANGE_DAYS - 1 : this.dateService.parse(to);
    const [start, end] = [fromEpochDay(first), fromEpochDay(last)];

    if (last < first || last - first >= RANGE_MAX_DAYS) {
      throw new BadRequestException(`There must be 1 to ${RANGE_MAX_DAYS} days from ${formatDate(start)} to ${formatDate(end)}`);
    }

    const count = toMonthIndex(end.year, end.month) - toMonthIndex(start.year, start.month) + 1;
    const targets = Array.from({ length: count }, (_, index) => addMonths(start, index));

    const [months, calendar] = await Promise.all([
      Promise.all(targets.map(async ({ year, month }) => tryCatch(this.habousService.getMonth(year, month)))),
      this.dateService.getCalendar(),
    ]);

    const tables = months.map(([, month]) => month).filter(isDefined).map(month => this.toTable(month, calendar, id));
    const days = tables.flatMap(({ days, timezone }) => days.map(day => ({ ...day, timezone })));
    const found = days.filter(({ date }) => date.timestamp >= first * SECONDS_PER_DAY && date.timestamp <= last * SECONDS_PER_DAY);

    if (found.length === 0) {
      throw months.find(([error]) => error)?.[0] ?? new NotFoundException(`Prayer times from ${formatDate(start)} to ${formatDate(end)} are not published`);
    }

    return { city: tables[0].city, from: formatDate(start), to: formatDate(end), days: found };
  }

  /**
   * @description
   * Gets the offset of a time zone from UTC, in minutes. Morocco moves its clocks around
   * Ramadan, so what is published along with the times comes before what is configured.
   *
   * @param timezone The time zone, as published.
   * @returns The offset, in minutes.
   */
  getOffset(timezone: string): number {
    return parseTimezone(timezone) ?? settings.utcOffset;
  }

  /**
   * @description
   * Makes the timing table of a city out of a month.
   *
   * @param month The month.
   * @param calendar The Hijri calendar.
   * @param id The identifier of the city.
   * @returns The prayer times of every day of the month.
   * @throws {NotFoundException} When the city does not exist.
   */
  private toTable(month: THabousMonth, calendar: HijriCalendar, id: number): TTimingTable {
    const city = this.findCity(month, id);
    const start = toEpochDay(month.year, month.month, 1);

    return {
      city: toCity(city),
      timezone: month.timezone,
      year: month.year,
      month: toGregorianMonth(month.month),
      days: city.days.map((times, index) => toPrayerTimes(toTarikh(calendar, start + index), times)),
    };
  }

  /**
   * @description
   * Gets the prayer times of a city for a date.
   *
   * @param id The identifier of the city.
   * @param epochDay The date, as a number of days since 1970-01-01.
   * @returns The prayer times of the day.
   * @throws {NotFoundException} When the city does not exist or the date is not published.
   */
  private async getPublishedDay(id: number, epochDay: number): Promise<TDayTimings> {
    const parts = fromEpochDay(epochDay);
    const [month, calendar] = await Promise.all([
      this.getPublishedMonth(parts.year, parts.month),
      this.dateService.getCalendar(),
    ]);
    const city = this.findCity(month, id);
    const times = city.days[parts.day - 1];

    if (!times) {
      throw new NotFoundException(`Prayer times of ${formatDate(parts)} are not published yet`);
    }

    return {
      city: toCity(city),
      timezone: month.timezone,
      ...toPrayerTimes(toTarikh(calendar, epochDay), times),
    };
  }

  /**
   * @description
   * Gets the prayer times of a Gregorian month.
   *
   * @param year The Gregorian year.
   * @param month The Gregorian month, starting from 1.
   * @returns The prayer times of every city.
   * @throws {NotFoundException} When the month is not published.
   */
  private async getPublishedMonth(year: number, month: number): Promise<THabousMonth> {
    const data = await this.habousService.getMonth(year, month);

    if (!data) {
      throw new NotFoundException(`Prayer times of ${formatDate({ year, month, day: 1 }).slice(0, 7)} are not published`);
    }

    return data;
  }

  /**
   * @description
   * Gets the latest published month, starting from the current one.
   * The Ministry of Habous may publish a month a few days late, or not be reachable.
   *
   * @returns The prayer times of every city.
   */
  private async getLatestMonth(): Promise<THabousMonth> {
    const today = fromEpochDay(this.dateService.getToday());
    const previous = addMonths(today, -1);

    const [error, current] = await tryCatch(this.getPublishedMonth(today.year, today.month));

    if (current) {
      return current;
    }

    const [, latest] = await tryCatch(this.getPublishedMonth(previous.year, previous.month));

    if (latest) {
      return latest;
    }

    throw error;
  }

  /**
   * @description
   * Finds a city of a month.
   *
   * @param month The month.
   * @param id The identifier of the city.
   * @returns The city, along with its prayer times.
   * @throws {NotFoundException} When the city does not exist.
   */
  private findCity(month: THabousMonth, id: number): THabousCity {
    const city = findCity(month, id);

    if (!city) {
      throw new NotFoundException(`City ${id} does not exist`);
    }

    return city;
  }

  // #endregion
}

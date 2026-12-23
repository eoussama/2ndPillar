import { Injectable, NotFoundException } from '@nestjs/common';

import {
  TCity,
  TDateParts,
  TDayTimings,
  TTimingTable,
  formatDate,
  fromEpochDay,
  toEpochDay,
  toGregorianMonth,
  toTarikh
} from '@eoussama/core';
import { HABOUS_DEFAULT_CITY, THabousCity, THabousMonth, findCity, toPrayerTimes } from '@eoussama/adhan';

import { DateService } from '../date';
import { HabousService } from '../habous';


@Injectable()
export class TimingsService {

  //#region Constructor

  constructor(
    private readonly dateService: DateService,
    private readonly habousService: HabousService
  ) { }

  //#endregion

  //#region Methods

  /**
   * @description
   * Lists the cities prayer times are published for.
   */
  async getCities(): Promise<TCity[]> {
    const { cities } = await this.getLatestMonth();

    return cities.map(({ id, name }) => ({ id, name }));
  }

  /**
   * @description
   * Gets the prayer times of a city for a date.
   *
   * @param id The identifier of the city.
   * @param date The Gregorian date (YYYY-MM-DD), defaults to the current date in Morocco.
   *
   * @throws {NotFoundException} When the city does not exist or the date is not published.
   */
  async getDay(id: number = HABOUS_DEFAULT_CITY, date?: string): Promise<TDayTimings> {
    const epochDay = this.dateService.parse(date);
    const parts = fromEpochDay(epochDay);
    const month = await this.getPublishedMonth(parts.year, parts.month);
    const city = this.getCity(month, id);
    const times = city.days[parts.day - 1];

    if (!times) {
      throw new NotFoundException(`Prayer times of ${formatDate(parts)} are not published yet`);
    }

    return {
      city: { id: city.id, name: city.name },
      timezone: month.timezone,
      ...toPrayerTimes(await this.dateService.getTarikh(epochDay), times)
    };
  }

  /**
   * @description
   * Gets the prayer times of a city for a whole Gregorian month.
   *
   * @param id The identifier of the city.
   * @param year The Gregorian year, defaults to the current one.
   * @param month The Gregorian month, defaults to the current one.
   *
   * @throws {NotFoundException} When the city does not exist or the month is not published.
   */
  async getMonth(id: number = HABOUS_DEFAULT_CITY, year?: number, month?: number): Promise<TTimingTable> {
    const today = fromEpochDay(this.dateService.getToday());
    const target = { year: year ?? today.year, month: month ?? today.month };
    const data = await this.getPublishedMonth(target.year, target.month);
    const city = this.getCity(data, id);
    const calendar = await this.dateService.getCalendar();
    const start = toEpochDay(data.year, data.month, 1);

    return {
      city: { id: city.id, name: city.name },
      timezone: data.timezone,
      year: data.year,
      month: toGregorianMonth(data.month),
      days: city.days.map((times, index) => toPrayerTimes(toTarikh(calendar, start + index), times))
    };
  }

  /**
   * @description
   * Gets the prayer times of a Gregorian month.
   *
   * @param year The Gregorian year.
   * @param month The Gregorian month, starting from 1.
   *
   * @throws {NotFoundException} When the month is not published.
   */
  private async getPublishedMonth(year: number, month: number): Promise<THabousMonth> {
    try {
      return await this.habousService.getMonth(year, month);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new NotFoundException(`Prayer times of ${formatDate({ year, month, day: 1 }).slice(0, 7)} are not published`);
      }

      throw error;
    }
  }

  /**
   * @description
   * Gets the latest published month, starting from the current one.
   * The Ministry of Habous may publish a month a few days late.
   */
  private async getLatestMonth(): Promise<THabousMonth> {
    const today = fromEpochDay(this.dateService.getToday());
    const previous: Pick<TDateParts, 'year' | 'month'> = today.month === 1
      ? { year: today.year - 1, month: 12 }
      : { year: today.year, month: today.month - 1 };

    try {
      return await this.getPublishedMonth(today.year, today.month);
    } catch (error) {
      if (error instanceof NotFoundException) {
        return this.getPublishedMonth(previous.year, previous.month);
      }

      throw error;
    }
  }

  /**
   * @description
   * Gets a city of a month.
   *
   * @param month The month.
   * @param id The identifier of the city.
   *
   * @throws {NotFoundException} When the city does not exist.
   */
  private getCity(month: THabousMonth, id: number): THabousCity {
    const city = findCity(month, id);

    if (!city) {
      throw new NotFoundException(`City ${id} does not exist`);
    }

    return city;
  }

  //#endregion
}

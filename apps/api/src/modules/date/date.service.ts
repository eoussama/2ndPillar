import {
  Calendar,
  getEvents,
  getToday,
  HijriCalendar,
  parseDate,
  parseGregorianDate,
  TEvent,
  toTarikh,
  TTarikh,
} from "@2ndpillar/core";

import { BadRequestException, Injectable } from "@nestjs/common";

import { RANGE_MESSAGE, settings } from "../../core";
import { HabousService } from "../habous";



/**
 * @description
 * Gets and converts dates.
 */
@Injectable()
export class DateService {
  // #region Constructor

  constructor(private readonly habousService: HabousService) { }

  // #endregion

  // #region Methods

  /**
   * @description
   * Gets the current date in Morocco,
   * as a number of days since 1970-01-01.
   *
   * @returns The epoch day of the current date.
   */
  getToday(): number {
    return getToday(settings.utcOffset);
  }

  /**
   * @description
   * Gets the Hijri calendar.
   *
   * @returns The Hijri calendar.
   */
  getCalendar(): Promise<HijriCalendar> {
    return this.habousService.getCalendar();
  }

  /**
   * @description
   * Parses a Gregorian date into a number of days since 1970-01-01,
   * the current date when there is none.
   *
   * @param date The Gregorian date (YYYY-MM-DD).
   * @returns The epoch day of the date.
   * @throws {BadRequestException} When the date does not exist.
   */
  parse(date?: string): number {
    if (date === undefined) {
      return this.getToday();
    }

    const epochDay = parseGregorianDate(date);

    if (epochDay === null) {
      throw new BadRequestException(`${date} is not a Gregorian date`);
    }

    return epochDay;
  }

  /**
   * @description
   * Gets the Tarikh (Hijri and Gregorian) of a Gregorian date.
   *
   * @param epochDay The date, as a number of days since 1970-01-01.
   * @returns The date in both calendars.
   * @throws {BadRequestException} When the date is out of range.
   */
  async getTarikh(epochDay: number): Promise<TTarikh> {
    const tarikh = toTarikh(await this.getCalendar(), epochDay);

    if (!HijriCalendar.isSupported(tarikh.hijri.year)) {
      throw new BadRequestException(RANGE_MESSAGE);
    }

    return tarikh;
  }

  /**
   * @description
   * Gets the Tarikh (Hijri and Gregorian) of a Gregorian date,
   * of the current date in Morocco when there is none.
   *
   * @param date The Gregorian date (YYYY-MM-DD).
   * @returns The date in both calendars.
   */
  async getDate(date?: string): Promise<TTarikh> {
    return this.getTarikh(this.parse(date));
  }

  /**
   * @description
   * Converts a date from a calendar to the other.
   *
   * @param date The date to convert (YYYY-MM-DD).
   * @param from The calendar the date is expressed in.
   * @returns The date in both calendars.
   * @throws {BadRequestException} When the date does not exist or is out of range.
   */
  async convert(date: string, from: Calendar = Calendar.Gregorian): Promise<TTarikh> {
    if (from === Calendar.Gregorian) {
      return this.getDate(date);
    }

    const parts = parseDate(date);

    if (!parts || !HijriCalendar.isSupported(parts.year)) {
      throw new BadRequestException(RANGE_MESSAGE);
    }

    const calendar = await this.getCalendar();

    try {
      return toTarikh(calendar, calendar.toEpochDay(parts));
    }
    catch {
      throw new BadRequestException(`${date} is not a Hijri date`);
    }
  }

  /**
   * @description
   * Gets the notable dates of a Hijri year,
   * of the current one when there is none.
   *
   * @param year The Hijri year.
   * @returns The notable dates, in order.
   */
  async getEvents(year?: number): Promise<TEvent[]> {
    const calendar = await this.getCalendar();
    const today = this.getToday();

    return getEvents(calendar, year ?? calendar.toHijri(today).year, today);
  }

  // #endregion
}

import { getCalendarMonth, getCalendarYear, TCalendarMonth, TCalendarYear } from "@2ndpillar/core";

import { Injectable } from "@nestjs/common";

import { DateService } from "../date";



/**
 * @description
 * Gets the months and the years of the Hijri calendar.
 */
@Injectable()
export class CalendarService {
  // #region Constructor

  constructor(private readonly dateService: DateService) { }

  // #endregion

  // #region Methods

  /**
   * @description
   * Gets a month of the Islamic calendar,
   * the current one when there is none.
   *
   * @param year The Hijri year.
   * @param month The Hijri month, starting from 1.
   * @returns The month, with all of its days.
   */
  async getMonth(year?: number, month?: number): Promise<TCalendarMonth> {
    const calendar = await this.dateService.getCalendar();
    const today = this.dateService.getToday();
    const current = calendar.toHijri(today);

    return getCalendarMonth(calendar, year ?? current.year, month ?? current.month, today);
  }

  /**
   * @description
   * Gets a year of the Islamic calendar.
   *
   * @param year The Hijri year.
   * @returns The year, with a summary of its months.
   */
  async getYear(year: number): Promise<TCalendarYear> {
    return getCalendarYear(await this.dateService.getCalendar(), year);
  }

  // #endregion
}

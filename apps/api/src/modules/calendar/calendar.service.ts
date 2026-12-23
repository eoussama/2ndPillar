import { Injectable } from '@nestjs/common';

import { TCalendarMonth, TCalendarYear, getCalendarMonth, getCalendarYear } from '@eoussama/core';

import { DateService } from '../date';


@Injectable()
export class CalendarService {

  //#region Constructor

  constructor(private readonly dateService: DateService) { }

  //#endregion

  //#region Methods

  /**
   * @description
   * Gets a month of the Islamic calendar,
   * the current one when there is none.
   *
   * @param year The Hijri year.
   * @param month The Hijri month, starting from 1.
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
   */
  async getYear(year: number): Promise<TCalendarYear> {
    return getCalendarYear(await this.dateService.getCalendar(), year);
  }

  //#endregion
}

import type { TDateParts, THijriAnchor, THijriDate } from "./types";

import {
  calculatedMonthStart,
  civilFromEpochDay,
  fromMonthIndex,
  HIJRI_MAX_YEAR,
  HIJRI_MIN_YEAR,
  parseGregorianDate,
  toMonthIndex,
} from "./helpers";



/**
 * @description
 * Hijri calendar.
 *
 * Months whose start was officially announced (moon sighting) are used as is,
 * every other month is calculated (Umm al-Qura) and adjusted next to the
 * announced ones so that months never overlap and always last 29 or 30 days.
 */
export class HijriCalendar {
  // #region Properties

  /**
   * @description
   * Maximum number of days an announced month start can be away
   * from the calculated one, anything further is ignored.
   */
  private static readonly MAX_DRIFT = 3;

  /**
   * @description
   * Officially announced month starts, by month index.
   */
  private readonly official = new Map<number, number>();

  /**
   * @description
   * Month indexes of the announced month starts, sorted.
   */
  private readonly indexes: number[] = [];

  /**
   * @description
   * Cache of the adjusted month starts, by month index.
   */
  private readonly adjusted = new Map<number, number>();

  // #endregion

  // #region Constructor

  /**
   * @description
   * Creates a calendar.
   *
   * @param anchors The officially announced month starts.
   */
  constructor(anchors: ReadonlyArray<THijriAnchor> = []) {
    for (const anchor of anchors) {
      const start = parseGregorianDate(anchor.start);
      const valid = start !== null
        && Number.isInteger(anchor.year)
        && Number.isInteger(anchor.month)
        && anchor.month >= 1
        && anchor.month <= 12;

      if (!valid) {
        continue;
      }

      const index = toMonthIndex(anchor.year, anchor.month);

      if (Math.abs(start - calculatedMonthStart(index)) <= HijriCalendar.MAX_DRIFT) {
        this.official.set(index, start);
      }
    }

    // The length of a month sets the start of the following one.
    for (const anchor of anchors) {
      const index = toMonthIndex(anchor.year, anchor.month);
      const start = this.official.get(index);
      const length = anchor.length === 29 || anchor.length === 30 ? anchor.length : null;

      if (start !== undefined && length !== null && !this.official.has(index + 1)) {
        this.official.set(index + 1, start + length);
      }
    }

    this.indexes = [...this.official.keys()].sort((a, b) => a - b);
  }

  // #endregion

  // #region Methods

  /**
   * @description
   * Whether a Hijri year is supported.
   *
   * @param year The Hijri year.
   * @returns Whether it is supported.
   */
  static isSupported(year: number): boolean {
    return Number.isInteger(year) && year >= HIJRI_MIN_YEAR && year <= HIJRI_MAX_YEAR;
  }

  /**
   * @description
   * Gets the first day of a Hijri month,
   * as a number of days since 1970-01-01.
   *
   * @param year The Hijri year.
   * @param month The Hijri month, starting from 1.
   * @returns The epoch day the month starts on.
   */
  getMonthStart(year: number, month: number): number {
    return this.getStart(toMonthIndex(year, month));
  }

  /**
   * @description
   * Gets the number of days of a Hijri month.
   *
   * @param year The Hijri year.
   * @param month The Hijri month, starting from 1.
   * @returns The number of days, 29 or 30.
   */
  getMonthLength(year: number, month: number): number {
    const index = toMonthIndex(year, month);

    return this.getStart(index + 1) - this.getStart(index);
  }

  /**
   * @description
   * Whether a Hijri month, or one of its days, was calculated
   * rather than officially announced.
   *
   * @param year The Hijri year.
   * @param month The Hijri month, starting from 1.
   * @param day The day of the month, the whole month when omitted.
   * @returns Whether it is estimated.
   */
  isEstimated(year: number, month: number, day?: number): boolean {
    const index = toMonthIndex(year, month);

    if (!this.official.has(index)) {
      return true;
    }

    // The 30th day stays uncertain until the following month is announced.
    return !this.official.has(index + 1) && (day === undefined || day > 29);
  }

  /**
   * @description
   * Converts a number of days since 1970-01-01 to a Hijri date.
   *
   * @param epochDay The number of days since 1970-01-01.
   * @returns The Hijri date.
   */
  toHijri(epochDay: number): THijriDate {
    // Close enough, and way cheaper than what the start of the months is calculated from.
    const guess = civilFromEpochDay(epochDay);
    let index = toMonthIndex(guess.year, guess.month);

    while (epochDay < this.getStart(index)) {
      index--;
    }

    while (epochDay >= this.getStart(index + 1)) {
      index++;
    }

    const { year, month } = fromMonthIndex(index);
    const day = epochDay - this.getStart(index) + 1;

    return { year, month, day, estimated: this.isEstimated(year, month, day) };
  }

  /**
   * @description
   * Converts a Hijri date to a number of days since 1970-01-01.
   *
   * @param date The Hijri date.
   * @returns The epoch day of the date.
   * @throws {RangeError} When the date does not exist.
   */
  toEpochDay(date: TDateParts): number {
    const { year, month, day } = date;
    const valid = Number.isInteger(year)
      && Number.isInteger(month)
      && Number.isInteger(day)
      && month >= 1
      && month <= 12
      && day >= 1
      && day <= this.getMonthLength(year, month);

    if (!valid) {
      throw new RangeError(`Invalid Hijri date: ${year}-${month}-${day}`);
    }

    return this.getMonthStart(year, month) + day - 1;
  }

  /**
   * @description
   * Gets the first day of a Hijri month,
   * as a number of days since 1970-01-01.
   *
   * @param index The month index.
   * @returns The epoch day the month starts on.
   */
  private getStart(index: number): number {
    const start = this.official.get(index) ?? this.adjusted.get(index);

    if (start !== undefined) {
      return start;
    }

    if (this.indexes.length === 0) {
      return calculatedMonthStart(index);
    }

    return index < this.indexes[0]
      ? this.walkBackward(index)
      : this.walkForward(index);
  }

  /**
   * @description
   * Gets the start of a month that follows an announced one, walking forward
   * from the latter until the calculated calendar can take over.
   *
   * @param index The month index.
   * @returns The epoch day the month starts on.
   */
  private walkForward(index: number): number {
    let cursor = this.indexes.filter(candidate => candidate < index).pop() ?? index;
    let previous = this.official.get(cursor) ?? calculatedMonthStart(cursor);

    while (cursor < index) {
      cursor++;

      const calculated = calculatedMonthStart(cursor);
      const start = Math.min(Math.max(calculated, previous + 29), previous + 30);

      this.adjusted.set(cursor, start);

      // Once aligned, the calculated calendar is followed as is.
      if (start === calculated) {
        return calculatedMonthStart(index);
      }

      previous = start;
    }

    return previous;
  }

  /**
   * @description
   * Gets the start of a month that precedes the first announced one, walking
   * backward from the latter until the calculated calendar can take over.
   *
   * @param index The month index.
   * @returns The epoch day the month starts on.
   */
  private walkBackward(index: number): number {
    let cursor = this.indexes[0];
    let next = this.official.get(cursor) ?? calculatedMonthStart(cursor);

    while (cursor > index) {
      cursor--;

      const calculated = calculatedMonthStart(cursor);
      const start = Math.min(Math.max(calculated, next - 30), next - 29);

      this.adjusted.set(cursor, start);

      // Once aligned, the calculated calendar is followed as is.
      if (start === calculated) {
        return calculatedMonthStart(index);
      }

      next = start;
    }

    return next;
  }

  // #endregion
}

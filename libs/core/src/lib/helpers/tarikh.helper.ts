import type { HijriCalendar } from "../hijri-calendar";
import type {
  TCalendarMonth,
  TCalendarMonthSummary,
  TCalendarYear,
  TDateParts,
  TEvent,
  TFastingDay,
  TMonth,
  TTarikh,
  TTarikhDetail,
  TTranslation,
} from "../types";
import { isDefined } from "@eoussama/core";
import { EVENTS, FASTING_DATES, FASTING_WEEK_DAYS, GREGORIAN_MONTHS, HIJRI_MONTHS, NO_FASTING, WEEK_DAYS, WHITE_DAYS } from "../consts";
import { Language } from "../enums";

import { formatDate, fromEpochDay, getWeekDay, SECONDS_PER_DAY } from "./date.helper";



/**
 * @description
 * Gets a month along with its name.
 *
 * @param month The month, starting from 1.
 * @param names The names of the months.
 * @returns The month.
 */
function toMonth(month: number, names: ReadonlyArray<TTranslation>): TMonth {
  return { number: month, name: { ...names[month - 1] } };
}

/**
 * @description
 * Gets a Hijri month along with its name.
 *
 * @param month The Hijri month, starting from 1.
 * @returns The month.
 */
export function toHijriMonth(month: number): TMonth {
  return toMonth(month, HIJRI_MONTHS);
}

/**
 * @description
 * Gets a Gregorian month along with its name.
 *
 * @param month The Gregorian month, starting from 1.
 * @returns The month.
 */
export function toGregorianMonth(month: number): TMonth {
  return toMonth(month, GREGORIAN_MONTHS);
}

/**
 * @description
 * Details a date.
 *
 * @param date The date.
 * @param weekDay The day of the week, from 0 (Sunday) to 6 (Saturday).
 * @param names The names of the months.
 * @returns The details of the date.
 */
function toDetail(date: TDateParts, weekDay: number, names: ReadonlyArray<TTranslation>): TTarikhDetail {
  return {
    date: formatDate(date),
    year: date.year,
    month: toMonth(date.month, names),
    day: {
      weekDay,
      monthDay: date.day,
      name: { ...WEEK_DAYS[weekDay] },
    },
  };
}

/**
 * @description
 * Gets the Tarikh (Hijri and Gregorian) of a date.
 *
 * @param calendar The Hijri calendar.
 * @param epochDay The date, as a number of days since 1970-01-01.
 * @returns The date in both calendars.
 */
export function toTarikh(calendar: HijriCalendar, epochDay: number): TTarikh {
  const hijri = calendar.toHijri(epochDay);
  const weekDay = getWeekDay(epochDay);

  return {
    timestamp: epochDay * SECONDS_PER_DAY,
    estimated: hijri.estimated,
    hijri: toDetail(hijri, weekDay, HIJRI_MONTHS),
    gregorian: toDetail(fromEpochDay(epochDay), weekDay, GREGORIAN_MONTHS),
  };
}

/**
 * @description
 * Gets the notable dates of a Hijri year, in chronological order.
 *
 * @param calendar The Hijri calendar.
 * @param year The Hijri year.
 * @param today The current date, as a number of days since 1970-01-01.
 * @returns The notable dates, in order.
 */
export function getEvents(calendar: HijriCalendar, year: number, today: number): TEvent[] {
  return EVENTS.map((event) => {
    const epochDay = calendar.getMonthStart(year, event.month) + event.day - 1;

    return {
      id: event.id,
      name: { ...event.name },
      date: toTarikh(calendar, epochDay),
      daysLeft: epochDay - today,
    };
  });
}

/**
 * @description
 * Gets the days of a Hijri year it is recommended to fast, in chronological order.
 *
 * @param calendar The Hijri calendar.
 * @param year The Hijri year.
 * @returns The days, without the ones it is an obligation to fast, nor the ones it is forbidden to.
 */
export function getFastingDays(calendar: HijriCalendar, year: number): TFastingDay[] {
  const start = calendar.getMonthStart(year, 1);
  const { length } = getCalendarYear(calendar, year);

  const isWithin = (day: number, { first, last }: { first: number; last: number }) => day >= first && day <= last;

  return Array.from({ length }, (_, index) => toTarikh(calendar, start + index)).flatMap((date) => {
    const { day: { monthDay, weekDay }, month } = date.hijri;

    if (NO_FASTING.some(period => period.month === month.number && isWithin(monthDay, period))) {
      return [];
    }

    const reasons = [
      FASTING_DATES.find(fast => fast.month === month.number && fast.day === monthDay)?.reason,
      isWithin(monthDay, WHITE_DAYS) ? "white" as const : undefined,
      FASTING_WEEK_DAYS[weekDay],
    ].filter(isDefined);

    return reasons.length ? [{ date, reasons }] : [];
  });
}

/**
 * @description
 * Summarizes a month of the Islamic calendar.
 *
 * @param calendar The Hijri calendar.
 * @param year The Hijri year.
 * @param month The Hijri month, starting from 1.
 * @returns The summary of the month.
 */
export function getCalendarMonthSummary(calendar: HijriCalendar, year: number, month: number): TCalendarMonthSummary {
  const start = calendar.getMonthStart(year, month);
  const length = calendar.getMonthLength(year, month);

  return {
    year,
    month: toHijriMonth(month),
    length,
    start: formatDate(fromEpochDay(start)),
    end: formatDate(fromEpochDay(start + length - 1)),
    estimated: calendar.isEstimated(year, month),
  };
}

/**
 * @description
 * Gets a month of the Islamic calendar.
 *
 * @param calendar The Hijri calendar.
 * @param year The Hijri year.
 * @param month The Hijri month, starting from 1.
 * @param today The current date, as a number of days since 1970-01-01.
 * @returns The month, with all of its days.
 */
export function getCalendarMonth(calendar: HijriCalendar, year: number, month: number, today: number): TCalendarMonth {
  const summary = getCalendarMonthSummary(calendar, year, month);
  const start = calendar.getMonthStart(year, month);

  return {
    ...summary,
    days: Array.from({ length: summary.length }, (_, index) => toTarikh(calendar, start + index)),
    events: getEvents(calendar, year, today).filter(event => event.date.hijri.month.number === month),
  };
}

/**
 * @description
 * Gets a year of the Islamic calendar.
 *
 * @param calendar The Hijri calendar.
 * @param year The Hijri year.
 * @returns The year, with a summary of its months.
 */
export function getCalendarYear(calendar: HijriCalendar, year: number): TCalendarYear {
  const months = Array.from({ length: 12 }, (_, index) => getCalendarMonthSummary(calendar, year, index + 1));

  return {
    year,
    length: months.reduce((total, month) => total + month.length, 0),
    months,
  };
}

/**
 * @description
 * Picks the name of a day or of a month to put it within a sentence,
 * where French and Spanish do not capitalize them.
 *
 * @param names The names.
 * @param lang The language.
 * @returns The name.
 */
export function toSentenceName(names: TTranslation, lang: Language): string {
  return lang === Language.French || lang === Language.Spanish ? names[lang].toLowerCase() : names[lang];
}

/**
 * @description
 * Writes a date out, such as `13 Rajab 1448`.
 *
 * @param date The date.
 * @param lang The language.
 * @returns The day, the month and the year.
 */
export function formatTarikh(date: TTarikhDetail, lang: Language): string {
  return [date.day.monthDay, toSentenceName(date.month.name, lang), date.year]
    .join(lang === Language.Spanish ? " de " : " ");
}

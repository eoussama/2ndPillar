import { EVENTS, GREGORIAN_MONTHS, HIJRI_MONTHS, WEEK_DAYS } from '../consts';
import { HijriCalendar } from '../hijri-calendar';
import {
  TCalendarMonth,
  TCalendarMonthSummary,
  TCalendarYear,
  TDateParts,
  TEvent,
  TMonth,
  TTarikh,
  TTarikhDetail,
  TTranslation
} from '../types';
import { SECONDS_PER_DAY, formatDate, fromEpochDay, getWeekDay } from './date.helper';

/**
 * @description
 * Gets a month along with its name.
 *
 * @param month The month, starting from 1.
 * @param names The names of the months.
 */
function toMonth(month: number, names: ReadonlyArray<TTranslation>): TMonth {
  return { number: month, name: { ...names[month - 1] } };
}

/**
 * @description
 * Gets a Hijri month along with its name.
 *
 * @param month The Hijri month, starting from 1.
 */
export function toHijriMonth(month: number): TMonth {
  return toMonth(month, HIJRI_MONTHS);
}

/**
 * @description
 * Gets a Gregorian month along with its name.
 *
 * @param month The Gregorian month, starting from 1.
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
 */
function toDetail(date: TDateParts, weekDay: number, names: ReadonlyArray<TTranslation>): TTarikhDetail {
  return {
    date: formatDate(date),
    year: date.year,
    month: toMonth(date.month, names),
    day: {
      weekDay,
      monthDay: date.day,
      name: { ...WEEK_DAYS[weekDay] }
    }
  };
}

/**
 * @description
 * Gets the Tarikh (Hijri and Gregorian) of a date.
 *
 * @param calendar The Hijri calendar.
 * @param epochDay The date, as a number of days since 1970-01-01.
 */
export function toTarikh(calendar: HijriCalendar, epochDay: number): TTarikh {
  const hijri = calendar.toHijri(epochDay);
  const weekDay = getWeekDay(epochDay);

  return {
    timestamp: epochDay * SECONDS_PER_DAY,
    estimated: hijri.estimated,
    hijri: toDetail(hijri, weekDay, HIJRI_MONTHS),
    gregorian: toDetail(fromEpochDay(epochDay), weekDay, GREGORIAN_MONTHS)
  };
}

/**
 * @description
 * Gets the notable dates of a Hijri year, in chronological order.
 *
 * @param calendar The Hijri calendar.
 * @param year The Hijri year.
 * @param today The current date, as a number of days since 1970-01-01.
 */
export function getEvents(calendar: HijriCalendar, year: number, today: number): TEvent[] {
  return EVENTS.map(event => {
    const epochDay = calendar.getMonthStart(year, event.month) + event.day - 1;

    return {
      id: event.id,
      name: { ...event.name },
      date: toTarikh(calendar, epochDay),
      daysLeft: epochDay - today
    };
  });
}

/**
 * @description
 * Summarizes a month of the Islamic calendar.
 *
 * @param calendar The Hijri calendar.
 * @param year The Hijri year.
 * @param month The Hijri month, starting from 1.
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
    estimated: calendar.isEstimated(year, month)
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
 */
export function getCalendarMonth(calendar: HijriCalendar, year: number, month: number, today: number): TCalendarMonth {
  const summary = getCalendarMonthSummary(calendar, year, month);
  const start = calendar.getMonthStart(year, month);

  return {
    ...summary,
    days: Array.from({ length: summary.length }, (_, index) => toTarikh(calendar, start + index)),
    events: getEvents(calendar, year, today).filter(event => event.date.hijri.month.number === month)
  };
}

/**
 * @description
 * Gets a year of the Islamic calendar.
 *
 * @param calendar The Hijri calendar.
 * @param year The Hijri year.
 */
export function getCalendarYear(calendar: HijriCalendar, year: number): TCalendarYear {
  const months = Array.from({ length: 12 }, (_, index) => getCalendarMonthSummary(calendar, year, index + 1));

  return {
    year,
    length: months.reduce((total, month) => total + month.length, 0),
    months
  };
}

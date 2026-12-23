import { TDateParts, TNullable } from '../types';
import { MS_PER_DAY } from './date.helper';

/**
 * @description
 * First Hijri year supported by the conversions.
 */
export const HIJRI_MIN_YEAR = 1318;

/**
 * @description
 * Last Hijri year supported by the conversions.
 */
export const HIJRI_MAX_YEAR = 1500;

/**
 * @description
 * Julian day number of 1 Muharram 1 AH
 * in the tabular (civil) Islamic calendar.
 */
const CIVIL_EPOCH = 1948440;

/**
 * @description
 * Julian day number of 1970-01-01.
 */
const UNIX_EPOCH = 2440588;

/**
 * @description
 * Cache of the calculated month starts, by month index.
 */
const starts = new Map<number, number>();

/**
 * @description
 * Umm al-Qura formatter, null when the runtime
 * does not ship that calendar.
 */
let formatter: TNullable<Intl.DateTimeFormat> | undefined;

/**
 * @description
 * Gets the index of a Hijri month, i.e. the number
 * of months elapsed since the beginning of year 0.
 *
 * @param year The Hijri year.
 * @param month The Hijri month, starting from 1.
 */
export function toMonthIndex(year: number, month: number): number {
  return year * 12 + (month - 1);
}

/**
 * @description
 * Gets the Hijri year and month of a month index.
 *
 * @param index The month index.
 */
export function fromMonthIndex(index: number): Pick<TDateParts, 'year' | 'month'> {
  return {
    year: Math.floor(index / 12),
    month: (index % 12) + 1
  };
}

/**
 * @description
 * Converts a date of the tabular (civil) Islamic calendar
 * to a number of days since 1970-01-01.
 *
 * @param year The Hijri year.
 * @param month The Hijri month, starting from 1.
 * @param day The day of the month.
 */
export function civilToEpochDay(year: number, month: number, day: number): number {
  const julian = Math.floor((11 * year + 3) / 30)
    + 354 * year
    + 30 * month
    - Math.floor((month - 1) / 2)
    + day
    + CIVIL_EPOCH
    - 385;

  return julian - UNIX_EPOCH;
}

/**
 * @description
 * Converts a number of days since 1970-01-01 to a date
 * of the tabular (civil) Islamic calendar.
 *
 * @param epochDay The number of days since 1970-01-01.
 */
export function civilFromEpochDay(epochDay: number): TDateParts {
  let l = epochDay + UNIX_EPOCH - CIVIL_EPOCH + 10632;
  const n = Math.floor((l - 1) / 10631);

  l = l - 10631 * n + 354;

  const j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719)
    + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);

  l = l
    - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50)
    - Math.floor(j / 16) * Math.floor((15238 * j) / 43)
    + 29;

  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;

  return { year, month, day };
}

/**
 * @description
 * Gets the Umm al-Qura formatter, when the runtime ships it.
 */
function getFormatter(): TNullable<Intl.DateTimeFormat> {
  if (formatter === undefined) {
    try {
      const candidate = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
        timeZone: 'UTC',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric'
      });

      formatter = candidate.resolvedOptions().calendar === 'islamic-umalqura' ? candidate : null;
    } catch {
      formatter = null;
    }
  }

  return formatter;
}

/**
 * @description
 * Converts a number of days since 1970-01-01 to a calculated Hijri date.
 * The Umm al-Qura calendar is used, falling back to the tabular (civil)
 * calendar when the runtime does not ship it.
 *
 * @param epochDay The number of days since 1970-01-01.
 */
export function calculatedFromEpochDay(epochDay: number): TDateParts {
  const umalqura = getFormatter();

  if (umalqura) {
    const parts = umalqura.formatToParts(new Date(epochDay * MS_PER_DAY));
    const read = (type: string) => parseInt(parts.find(part => part.type === type)?.value ?? '', 10);
    const date = { year: read('year'), month: read('month'), day: read('day') };

    if (Number.isInteger(date.year) && Number.isInteger(date.month) && Number.isInteger(date.day)) {
      return date;
    }
  }

  return civilFromEpochDay(epochDay);
}

/**
 * @description
 * Gets the calculated start of a Hijri month,
 * as a number of days since 1970-01-01.
 *
 * @param index The month index.
 */
export function calculatedMonthStart(index: number): number {
  const cached = starts.get(index);

  if (cached !== undefined) {
    return cached;
  }

  const { year, month } = fromMonthIndex(index);
  const civil = civilToEpochDay(year, month, 1);

  // The calculated calendar never drifts from the civil one by more than a few days.
  const offset = [0, -1, 1, -2, 2, -3, 3].find(candidate => {
    const date = calculatedFromEpochDay(civil + candidate);

    return date.year === year && date.month === month && date.day === 1;
  });

  const start = civil + (offset ?? 0);
  starts.set(index, start);

  return start;
}

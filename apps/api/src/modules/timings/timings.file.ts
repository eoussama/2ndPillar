import type { TTimingRange, TTranslation } from "@2ndpillar/core";
import { DAY_TIMES, getDayTimes, Language, PRAYER_NAMES } from "@2ndpillar/core";



/**
 * @description
 * Names of the columns that are not times.
 */
const COLUMNS = {
  date: { ar: "التاريخ", en: "Date", es: "Fecha", fr: "Date" },
  day: { ar: "اليوم", en: "Day", es: "Día", fr: "Jour" },
  hijri: { ar: "التاريخ الهجري", en: "Hijri date", es: "Fecha hégira", fr: "Date hégirienne" },
  timezone: { ar: "المنطقة الزمنية", en: "Time zone", es: "Zona horaria", fr: "Fuseau horaire" },
} satisfies Record<string, TTranslation>;

/**
 * @description
 * Tells spreadsheets that the file is in UTF-8: Excel gets Arabic and accents wrong without it.
 */
const MARK = "\uFEFF";

/**
 * @description
 * Writes prayer times as a file spreadsheets can open, a day on each line. No value needs quotes:
 * they are dates, times, and names of days and of time zones.
 *
 * @param range The prayer times.
 * @param lang The language of the names.
 * @param separator What the values are separated with.
 * @returns The content of the file.
 */
export function toCsv(range: TTimingRange, lang: Language, separator: string): string {
  const { date, day, hijri, timezone } = COLUMNS;
  const header = [date, day, hijri, ...DAY_TIMES.map(id => PRAYER_NAMES[id]), timezone].map(name => name[lang]);

  const lines = range.days.map(day => [
    day.date.gregorian.date,
    day.date.gregorian.day.name[lang],
    day.date.hijri.date,
    ...getDayTimes(day).map(({ time }) => time),
    day.timezone,
  ]);

  return MARK + [header, ...lines].map(line => `${line.join(separator)}\r\n`).join("");
}

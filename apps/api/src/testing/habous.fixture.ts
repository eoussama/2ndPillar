import { THabousMonth } from "@2ndpillar/adhan";

import { HijriCalendar, THijriAnchor } from "@2ndpillar/core";



/**
 * @description
 * The date tests take place on, 2026-12-23 (13 Rajab 1448).
 */
export const NOW = Date.UTC(2026, 11, 23, 10, 30);

/**
 * @description
 * Hijri month starts, as announced by the Ministry of Habous.
 */
export const anchors: THijriAnchor[] = [
  { year: 1448, month: 6, start: "2026-11-11", length: 30 },
  { year: 1448, month: 7, start: "2026-12-11", length: null },
];

export const calendar = new HijriCalendar(anchors);

/**
 * @description
 * Hijri month starts, as published by the Ministry of Habous.
 */
export const hijriSource = `
  window.HIJRI = {
    mois: [
      // source : annonce du Ministère
      { debut: '2026-11-11', mois: 6, annee: 1448, duree: 30 },
      { debut: '2026-12-11', mois: 7, annee: 1448, duree: null }
    ]
  };
`;

/**
 * @description
 * Builds the prayer times of a month. The day of the month
 * is used as the minutes of every time to tell days apart.
 *
 * @param year The Gregorian year.
 * @param month The Gregorian month, starting from 1.
 * @param length The number of published days, all of them by default.
 * @returns The month.
 */
export function buildMonth(year = 2026, month = 12, length = new Date(Date.UTC(year, month, 0)).getUTCDate()): THabousMonth {
  const days = (hour: number) => Array.from({ length }, (_, index) => {
    const minutes = String(index + 1).padStart(2, "0");

    return {
      fajr: `0${hour}:${minutes}`,
      sunrise: `0${hour + 1}:${minutes}`,
      dhuhr: `12:${minutes}`,
      asr: `15:${minutes}`,
      maghrib: `17:${minutes}`,
      isha: `19:${minutes}`,
    };
  });

  return {
    year,
    month,
    timezone: "GMT",
    cities: [
      { id: 14, name: "طنجة", days: days(5) },
      { id: 94, name: "تاهلة", days: days(6) },
    ],
  };
}

/**
 * @description
 * Builds the prayer times of a month, as published by the Ministry of Habous.
 *
 * @param year The Gregorian year.
 * @param month The Gregorian month, starting from 1.
 * @returns The content of the file.
 */
export function buildMonthSource(year = 2026, month = 12): string {
  const data = buildMonth(year, month);

  const payload = {
    annee: data.year,
    mois: data.month,
    fuseau: data.timezone,
    cols: ["Fajr", "Chorouq", "Dhuhr", "Asr", "Maghrib", "Ishae"],
    villes: data.cities.map(city => ({
      c: city.id,
      n: city.name,
      h: city.days.map(day => [day.fajr, day.sunrise, day.dhuhr, day.asr, day.maghrib, day.isha]),
    })),
  };

  return `(window.HORAIRES_MOIS=window.HORAIRES_MOIS||[]).push(${JSON.stringify(payload)});\n`;
}

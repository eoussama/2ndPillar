import type { TTimings, TTranslation } from "../types";



/**
 * @description
 * Prayers, in the order they are prayed throughout the day.
 */
export const PRAYERS: ReadonlyArray<keyof TTimings> = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

/**
 * @description
 * What happens throughout the day, in order: the prayers and the sunrise.
 */
export const DAY_TIMES = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"] as const;

/**
 * @description
 * The day of the week of the Friday prayer.
 */
export const FRIDAY = 5;

/**
 * @description
 * Names of the prayers, and of the sunrise.
 */
export const PRAYER_NAMES: Readonly<Record<keyof TTimings | "sunrise", TTranslation>> = {
  fajr: { ar: "الفجر", en: "Fajr", es: "Fayr", fr: "Fajr" },
  sunrise: { ar: "الشروق", en: "Sunrise", es: "Amanecer", fr: "Lever du soleil" },
  dhuhr: { ar: "الظهر", en: "Dhuhr", es: "Duhr", fr: "Dohr" },
  asr: { ar: "العصر", en: "Asr", es: "Asr", fr: "Asr" },
  maghrib: { ar: "المغرب", en: "Maghrib", es: "Magrib", fr: "Maghrib" },
  isha: { ar: "العشاء", en: "Isha", es: "Isha", fr: "Icha" },
};

/**
 * @description
 * Name of the Friday prayer, which replaces the Dhuhr.
 */
export const JUMUAH_NAME: TTranslation = { ar: "الجمعة", en: "Jumuah", es: "Yumu'a", fr: "Joumoua" };

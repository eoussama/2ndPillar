import type { TFastingReason, TTranslation } from "../types";
import { HijriMonth } from "../enums";



/**
 * @description
 * The days of the week it is recommended to fast, from 0 (Sunday) to 6 (Saturday).
 */
export const FASTING_WEEK_DAYS: Readonly<Record<number, TFastingReason>> = { 1: "monday", 4: "thursday" };

/**
 * @description
 * The days of the Hijri year it is recommended to fast.
 */
export const FASTING_DATES: ReadonlyArray<{ month: HijriMonth; day: number; reason: TFastingReason }> = [
  { month: HijriMonth.Muharram, day: 10, reason: "ashura" },
  { month: HijriMonth.DhuAlHijjah, day: 9, reason: "arafah" },
];

/**
 * @description
 * The days of each Hijri month it is recommended to fast.
 */
export const WHITE_DAYS = { first: 13, last: 15 };

/**
 * @description
 * What is not up to anyone, from a day of a Hijri month to another: fasting Ramadan is an
 * obligation, and fasting both Eids and the three days that follow Eid al-Adha is forbidden.
 */
export const NO_FASTING: ReadonlyArray<{ month: HijriMonth; first: number; last: number }> = [
  { month: HijriMonth.Ramadan, first: 1, last: 30 },
  { month: HijriMonth.Shawwal, first: 1, last: 1 },
  { month: HijriMonth.DhuAlHijjah, first: 10, last: 13 },
];

/**
 * @description
 * Names of the fasts.
 */
export const FASTING_NAMES: Readonly<Record<TFastingReason, TTranslation>> = {
  arafah: { ar: "صيام يوم عرفة", en: "Fast of the Day of Arafah", es: "Ayuno del Día de Arafah", fr: "Jeûne du jour d'Arafat" },
  ashura: { ar: "صيام عاشوراء", en: "Fast of Ashura", es: "Ayuno de Ashura", fr: "Jeûne d'Achoura" },
  monday: { ar: "صيام الإثنين", en: "Monday fast", es: "Ayuno del lunes", fr: "Jeûne du lundi" },
  thursday: { ar: "صيام الخميس", en: "Thursday fast", es: "Ayuno del jueves", fr: "Jeûne du jeudi" },
  white: { ar: "صيام الأيام البيض", en: "Fast of the white days", es: "Ayuno de los días blancos", fr: "Jeûne des jours blancs" },
};

import type { TTranslation } from "../types";

import { HijriMonth } from "../enums";



/**
 * @description
 * Definition of a notable date of the Islamic calendar.
 */
export type TEventDefinition = {

  /**
   * @description
   * Identifier of the event.
   */
  id: string;

  /**
   * @description
   * Hijri month of the event.
   */
  month: HijriMonth;

  /**
   * @description
   * Day of the month of the event.
   */
  day: number;

  /**
   * @description
   * Name of the event.
   */
  name: TTranslation;
};

/**
 * @description
 * Notable dates of the Islamic calendar, in chronological order.
 */
export const EVENTS: ReadonlyArray<TEventDefinition> = [
  {
    id: "new-year",
    month: HijriMonth.Muharram,
    day: 1,
    name: { ar: "رأس السنة الهجرية", en: "Islamic New Year", es: "Año Nuevo Islámico", fr: "Nouvel An hégirien" },
  },
  {
    id: "ashura",
    month: HijriMonth.Muharram,
    day: 10,
    name: { ar: "عاشوراء", en: "Ashura", es: "Ashura", fr: "Achoura" },
  },
  {
    id: "mawlid",
    month: HijriMonth.RabiAlAwwal,
    day: 12,
    name: { ar: "المولد النبوي الشريف", en: "Mawlid", es: "Mawlid", fr: "Mawlid" },
  },
  {
    id: "isra-miraj",
    month: HijriMonth.Rajab,
    day: 27,
    name: { ar: "الإسراء والمعراج", en: "Isra and Miraj", es: "Isra y Miraj", fr: "Isra et Miraj" },
  },
  {
    id: "mid-shaban",
    month: HijriMonth.Shaban,
    day: 15,
    name: { ar: "النصف من شعبان", en: "Mid-Shaban", es: "Mitad de Shaabán", fr: "Mi-Chaabane" },
  },
  {
    id: "ramadan",
    month: HijriMonth.Ramadan,
    day: 1,
    name: { ar: "فاتح رمضان", en: "Start of Ramadan", es: "Inicio de Ramadán", fr: "Début du Ramadan" },
  },
  {
    id: "laylat-al-qadr",
    month: HijriMonth.Ramadan,
    day: 27,
    name: { ar: "ليلة القدر", en: "Laylat al-Qadr", es: "Laylat al-Qadr", fr: "Laylat al-Qadr" },
  },
  {
    id: "eid-al-fitr",
    month: HijriMonth.Shawwal,
    day: 1,
    name: { ar: "عيد الفطر", en: "Eid al-Fitr", es: "Eid al-Fitr", fr: "Aïd al-Fitr" },
  },
  {
    id: "arafah",
    month: HijriMonth.DhuAlHijjah,
    day: 9,
    name: { ar: "يوم عرفة", en: "Day of Arafah", es: "Día de Arafah", fr: "Jour d'Arafat" },
  },
  {
    id: "eid-al-adha",
    month: HijriMonth.DhuAlHijjah,
    day: 10,
    name: { ar: "عيد الأضحى", en: "Eid al-Adha", es: "Eid al-Adha", fr: "Aïd al-Adha" },
  },
];

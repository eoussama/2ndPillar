import type { THabousTimes } from "../types";



/**
 * @description
 * Website of the Moroccan Ministry of Habous and Islamic Affairs.
 */
export const HABOUS_URL = "https://www.habous.gov.ma";

/**
 * @description
 * Path of the officially announced Hijri month starts.
 */
export const HABOUS_HIJRI_PATH = "data/hijri.js";

/**
 * @description
 * Identifier of the default city, Tangier.
 */
export const HABOUS_DEFAULT_CITY = 14;

/**
 * @description
 * Identifiers of cities that were removed for being duplicates,
 * along with the identifier that was kept.
 */
export const HABOUS_CITY_ALIASES: Readonly<Record<number, number>> = {
  303: 94,
};

/**
 * @description
 * Columns of the published times.
 */
export const HABOUS_COLUMNS: Readonly<Record<string, keyof THabousTimes>> = {
  Fajr: "fajr",
  Chorouq: "sunrise",
  Dhuhr: "dhuhr",
  Asr: "asr",
  Maghrib: "maghrib",
  Ishae: "isha",
};

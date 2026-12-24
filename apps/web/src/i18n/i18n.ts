import type { TStringKey } from "./strings";
import { Language } from "@2ndpillar/core";
import { STRINGS } from "./strings";



/**
 * @description
 * A language of the page: the ones of the API, and Darija, the Arabic of Morocco.
 */
export type TPageLanguage = Language | "ary";

/**
 * @description
 * Names of the languages of the API, each in its own.
 */
export const API_LANGUAGES: Readonly<Record<Language, string>> = {
  [Language.Arabic]: "العربية",
  [Language.English]: "English",
  [Language.Spanish]: "Español",
  [Language.French]: "Français",
};

/**
 * @description
 * Names of the languages of the page, each in its own.
 */
export const PAGE_LANGUAGES: Readonly<Record<TPageLanguage, string>> = {
  ar: API_LANGUAGES.ar,
  ary: "الدارجة",
  en: API_LANGUAGES.en,
  es: API_LANGUAGES.es,
  fr: API_LANGUAGES.fr,
};

/**
 * @description
 * Locales dates and numbers are formatted for. Morocco writes Arabic with Western digits.
 */
const LOCALES: Readonly<Record<TPageLanguage, string>> = {
  ar: "ar-MA-u-nu-latn",
  ary: "ar-MA-u-nu-latn",
  en: "en-US",
  es: "es-ES",
  fr: "fr-FR",
};

/**
 * @description
 * The units in Darija, which browsers do not know: one, two, a few and many of them.
 */
const DARIJA_UNITS = {
  day: ["نهار", "يوماين", "{count} أيام", "{count} يوم"],
  hour: ["ساعة", "ساعتين", "{count} د السوايع", "{count} ساعة"],
  minute: ["دقيقة", "جوج دقايق", "{count} د الدقايق", "{count} دقيقة"],
  second: ["ثانية", "جوج ثواني", "{count} د الثواني", "{count} ثانية"],
} as const;

/**
 * @description
 * Whether a value is a language of the page.
 *
 * @param value The value.
 * @returns Whether it is one.
 */
export function isLanguage(value: unknown): value is TPageLanguage {
  return typeof value === "string" && Object.hasOwn(PAGE_LANGUAGES, value);
}

/**
 * @description
 * Gets the language to name things in, as the API has no names in Darija.
 *
 * @param lang The language of the page.
 * @returns The language of the API.
 */
export function toApiLanguage(lang: TPageLanguage): Language {
  return lang === "ary" ? Language.Arabic : lang;
}

/**
 * @description
 * Gets the direction a language is written in.
 *
 * @param lang The language.
 * @returns The direction.
 */
export function getDirection(lang: TPageLanguage): "ltr" | "rtl" {
  return toApiLanguage(lang) === Language.Arabic ? "rtl" : "ltr";
}

/**
 * @description
 * Picks the first supported language out of the preferred ones.
 *
 * @param preferred The preferred languages, such as `fr-MA`.
 * @returns The language, English when none is supported.
 */
export function pickLanguage(preferred: ReadonlyArray<string>): TPageLanguage {
  return preferred.map(tag => tag.toLowerCase().split("-")[0]).find(isLanguage) ?? Language.English;
}

/**
 * @description
 * Gets a text.
 *
 * @param lang The language.
 * @param key The identifier of the text.
 * @param values What to replace its `{placeholders}` with.
 * @returns The text.
 */
export function translate(lang: TPageLanguage, key: TStringKey, values: Record<string, string | number> = {}): string {
  return STRINGS[lang][key].replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
}

/**
 * @description
 * Formats a quantity along with its unit, to be put after a preposition.
 *
 * @param lang The language.
 * @param value The quantity.
 * @param unit The unit.
 * @param unitDisplay Whether the unit is written in full.
 * @returns The quantity and its unit.
 */
export function formatUnit(lang: TPageLanguage, value: number, unit: "day" | "hour" | "minute" | "second", unitDisplay: "long" | "short" = "long"): string {
  if (lang === "ary") {
    const [one, two, few, many] = DARIJA_UNITS[unit];
    const form = value === 1 ? one : value === 2 ? two : value >= 3 && value <= 10 ? few : many;

    return form.replace("{count}", String(value));
  }

  const text = new Intl.NumberFormat(LOCALES[lang], { style: "unit", unit, unitDisplay }).format(value);

  // Arabic has a dual, whose ending changes after a preposition.
  return lang === Language.Arabic && value === 2 ? text.replace(/ان$/, "ين") : text;
}

/**
 * @description
 * Formats a number of seconds as hours and minutes, or as seconds within the last minute.
 *
 * @param lang The language.
 * @param seconds The number of seconds.
 * @returns The duration.
 */
export function formatDuration(lang: TPageLanguage, seconds: number): string {
  const isArabic = getDirection(lang) === "rtl";

  // A quantity stays on the same line as its unit.
  const format = (value: number, unit: "hour" | "minute" | "second") =>
    formatUnit(lang, value, unit, isArabic ? "long" : "short").replaceAll(" ", "\u00A0");

  if (seconds < 60) {
    return format(Math.max(0, Math.floor(seconds)), "second");
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);

  return [hours && format(hours, "hour"), minutes && format(minutes, "minute")]
    .filter(Boolean)
    .join(isArabic ? " و" : " ");
}

/**
 * @description
 * Formats a Gregorian date without its year, as short as it gets.
 *
 * @param lang The language.
 * @param timestamp The Unix timestamp (seconds) of the date at midnight UTC.
 * @returns The day and the month.
 */
export function formatShortDate(lang: TPageLanguage, timestamp: number): string {
  return new Intl.DateTimeFormat(LOCALES[lang], { calendar: "gregory", day: "numeric", month: "short", timeZone: "UTC" }).format(timestamp * 1_000);
}

/**
 * @description
 * Formats a number.
 *
 * @param lang The language.
 * @param value The number.
 * @returns The number, with its thousands separated.
 */
export function formatNumber(lang: TPageLanguage, value: number): string {
  return new Intl.NumberFormat(LOCALES[lang], { maximumFractionDigits: 1 }).format(value);
}

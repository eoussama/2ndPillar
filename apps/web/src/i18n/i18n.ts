import type { TStringKey } from "./strings";
import { Language } from "@2ndpillar/core";
import { STRINGS } from "./strings";



/**
 * @description
 * Names of the languages, each in its own.
 */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = {
  [Language.Arabic]: "العربية",
  [Language.English]: "English",
  [Language.Spanish]: "Español",
  [Language.French]: "Français",
};

/**
 * @description
 * Locales dates and numbers are formatted for. Morocco writes Arabic with Western digits.
 */
const LOCALES: Readonly<Record<Language, string>> = {
  [Language.Arabic]: "ar-MA-u-nu-latn",
  [Language.English]: "en-US",
  [Language.Spanish]: "es-ES",
  [Language.French]: "fr-FR",
};

/**
 * @description
 * Whether a value is a supported language.
 *
 * @param value The value.
 * @returns Whether it is one.
 */
export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && Object.hasOwn(LANGUAGE_NAMES, value);
}

/**
 * @description
 * Picks the first supported language out of the preferred ones.
 *
 * @param preferred The preferred languages, such as `fr-MA`.
 * @returns The language, English when none is supported.
 */
export function pickLanguage(preferred: ReadonlyArray<string>): Language {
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
export function translate(lang: Language, key: TStringKey, values: Record<string, string | number> = {}): string {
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
export function formatUnit(lang: Language, value: number, unit: "day" | "hour" | "minute" | "second", unitDisplay: "long" | "short" = "long"): string {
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
export function formatDuration(lang: Language, seconds: number): string {
  const format = (value: number, unit: "hour" | "minute" | "second") =>
    formatUnit(lang, value, unit, lang === Language.Arabic ? "long" : "short");

  if (seconds < 60) {
    return format(Math.max(0, Math.floor(seconds)), "second");
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);

  return [hours && format(hours, "hour"), minutes && format(minutes, "minute")]
    .filter(Boolean)
    .join(lang === Language.Arabic ? " و" : " ");
}

/**
 * @description
 * Formats a number.
 *
 * @param lang The language.
 * @param value The number.
 * @returns The number, with its thousands separated.
 */
export function formatNumber(lang: Language, value: number): string {
  return new Intl.NumberFormat(LOCALES[lang], { maximumFractionDigits: 1 }).format(value);
}

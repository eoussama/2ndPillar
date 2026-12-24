import type { TTarikhDetail, TTranslation } from "@2ndpillar/core";
import type { TPageLanguage, TStringKey } from "./i18n";
import { formatTarikh, toSentenceName } from "@2ndpillar/core";
import { createMemo, createRoot } from "solid-js";
import { formatDuration, formatNumber, formatUnit, getDirection, toApiLanguage, translate } from "./i18n";
import { preferences } from "./preferences";



/**
 * @description
 * Gets the language of the page. Whatever reads it, or calls one of the functions below,
 * follows it, and only it: the other preferences changing is no reason to write everything
 * again, nor to forget the language that was picked for the calendar or for the printed page.
 *
 * @returns The language.
 */
export const lang = createRoot(() => createMemo(() => preferences().lang));

/**
 * @description
 * Gets a text in the language of the page.
 *
 * @param key The identifier of the text.
 * @param values What to replace its placeholders with.
 * @returns The text.
 */
export const t = (key: TStringKey, values?: Record<string, string | number>) => translate(lang(), key, values);

/**
 * @description
 * Picks the name of something.
 *
 * @param names The names.
 * @param language The language, the one of the page by default.
 * @returns The name.
 */
export const nameOf = (names: TTranslation, language: TPageLanguage = lang()) => names[toApiLanguage(language)];

/**
 * @description
 * Picks the name of a day or of a month to put it within a sentence.
 *
 * @param names The names.
 * @returns The name.
 */
export const inSentence = (names: TTranslation) => toSentenceName(names, toApiLanguage(lang()));

/**
 * @description
 * Formats a duration in the language of the page.
 *
 * @param seconds The number of seconds.
 * @returns The duration.
 */
export const duration = (seconds: number) => formatDuration(lang(), seconds);

/**
 * @description
 * Formats a quantity along with its unit in the language of the page.
 *
 * @param value The quantity.
 * @param unit The unit.
 * @returns The quantity and its unit.
 */
export const quantity = (value: number, unit: "day" | "minute") => formatUnit(lang(), value, unit);

/**
 * @description
 * Tells how far a day is in the language of the page.
 *
 * @param days The number of days until then.
 * @returns The text, such as `in 3 days`.
 */
export function distance(days: number): string {
  if (days === 0) {
    return t("isToday");
  }

  return days === 1 ? t("dayLeft") : t("timeLeft", { time: quantity(days, "day") });
}

/**
 * @description
 * Formats a number in the language of the page.
 *
 * @param value The number.
 * @returns The number.
 */
export const number = (value: number) => formatNumber(lang(), value);

/**
 * @description
 * Gets what separates the items of a list in the language of the page.
 *
 * @returns The comma and the space after it.
 */
export const comma = () => getDirection(lang()) === "rtl" ? "، " : ", ";

/**
 * @description
 * Formats a date in the language of the page.
 *
 * @param date The date.
 * @returns The day, the month and the year.
 */
export const dateOf = (date: TTarikhDetail) => formatTarikh(date, toApiLanguage(lang()));

/**
 * @description
 * Formats a date in the language of the page, to put it within a sentence.
 *
 * @param date The date.
 * @returns The name of the day, then the day, the month and the year.
 */
export const fullDateOf = (date: TTarikhDetail) => `${inSentence(date.day.name)} ${dateOf(date)}`;

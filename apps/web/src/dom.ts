import type { TTarikhDetail, TTranslation } from "@2ndpillar/core";
import type { TStringKey } from "./i18n";
import { formatTarikh, toSentenceName } from "@2ndpillar/core";
import { formatDuration, formatNumber, formatUnit, LANGUAGE_NAMES, translate } from "./i18n";
import { preferences } from "./preferences";



/**
 * @description
 * Gets an element of the page.
 *
 * @param id The identifier of the element.
 * @returns The element.
 * @throws {Error} When the page does not have it.
 */
export function find<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error(`#${id} is missing`);
  }

  return element as T;
}

/**
 * @description
 * Creates an element. Its content is always text, never markup.
 *
 * @param tag The name of the element.
 * @param props Its properties.
 * @param children Its content.
 * @returns The element.
 */
export function create<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<Omit<HTMLElementTagNameMap[K], "dataset" | "style">> = {},
  ...children: Array<Node | string>
): HTMLElementTagNameMap[K] {
  const element = Object.assign(document.createElement(tag), props);

  element.append(...children);

  return element;
}

/**
 * @description
 * Gets a text in the language of the page.
 *
 * @param key The identifier of the text.
 * @param values What to replace its placeholders with.
 * @returns The text.
 */
export const t = (key: TStringKey, values?: Record<string, string | number>) => translate(preferences.lang, key, values);

/**
 * @description
 * Picks the name of something in the language of the page.
 *
 * @param names The names.
 * @returns The name.
 */
export const nameOf = (names: TTranslation) => names[preferences.lang];

/**
 * @description
 * Formats a duration in the language of the page.
 *
 * @param seconds The number of seconds.
 * @returns The duration.
 */
export const duration = (seconds: number) => formatDuration(preferences.lang, seconds);

/**
 * @description
 * Formats a quantity along with its unit in the language of the page.
 *
 * @param value The quantity.
 * @param unit The unit.
 * @returns The quantity and its unit.
 */
export const quantity = (value: number, unit: "day" | "minute") => formatUnit(preferences.lang, value, unit);

/**
 * @description
 * Formats a number in the language of the page.
 *
 * @param value The number.
 * @returns The number.
 */
export const number = (value: number) => formatNumber(preferences.lang, value);

/**
 * @description
 * Picks the name of a day or of a month to put it within a sentence.
 *
 * @param names The names.
 * @returns The name.
 */
export const inSentence = (names: TTranslation) => toSentenceName(names, preferences.lang);

/**
 * @description
 * Formats a date in the language of the page.
 *
 * @param date The date.
 * @returns The day, the month and the year.
 */
export const dateOf = (date: TTarikhDetail) => formatTarikh(date, preferences.lang);

/**
 * @description
 * Fills a list of languages to choose from.
 *
 * @param select The list.
 */
export function fillLanguages(select: HTMLSelectElement): void {
  select.replaceChildren(...Object.entries(LANGUAGE_NAMES).map(([value, name]) => create("option", { value, lang: value }, name)));
}

/**
 * @description
 * Writes the texts of the page in its language.
 */
export function translatePage(): void {
  const { lang } = preferences;

  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

  for (const element of document.querySelectorAll<HTMLElement>("[data-t]")) {
    element.textContent = t(element.dataset.t as TStringKey);
  }

  for (const element of document.querySelectorAll<HTMLElement>("[data-t-label]")) {
    element.setAttribute("aria-label", t(element.dataset.tLabel as TStringKey));
  }
}

/**
 * @description
 * Shows that something could not be loaded, along with a way to try again.
 *
 * @param container Where to show it.
 * @param retry What to do to try again.
 */
export function showFailure(container: HTMLElement, retry: () => void): void {
  container.replaceChildren(create("p", { className: "failure", role: "alert" }, `${t("loadFailed")} `, create("button", {
    type: "button",
    className: "link",
    textContent: t("retry"),
    onclick: retry,
  })));
}

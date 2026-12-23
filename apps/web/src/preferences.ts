import type { TFeedOptions } from "./feeds";
import type { TPageLanguage } from "./i18n";
import { HABOUS_DEFAULT_CITY } from "@2ndpillar/adhan";
import { createSignal } from "solid-js";
import { isLanguage, pickLanguage } from "./i18n";



/**
 * @description
 * The themes to choose from, the first one following the browser.
 */
export const THEMES = ["auto", "light", "dark"] as const;

/**
 * @description
 * What the visitor chose, which only their browser remembers: the options
 * of their calendar, along with the language and the theme of the page.
 */
export type TPreferences = Omit<TFeedOptions, "lang"> & { lang: TPageLanguage; theme: typeof THEMES[number] };

const KEY = "2ndpillar:preferences";

/**
 * @description
 * Reads what the visitor chose earlier.
 *
 * @returns The preferences, with default values for what is missing or not valid.
 */
function read(): TPreferences {
  let stored: Partial<Record<keyof TPreferences, unknown>> = {};

  try {
    stored = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  }
  catch {
    // The storage is blocked or was tampered with.
  }

  return {
    lang: isLanguage(stored.lang) ? stored.lang : pickLanguage(navigator.languages),
    city: Number.isInteger(stored.city) ? stored.city as number : HABOUS_DEFAULT_CITY,
    alarm: Number.isInteger(stored.alarm) ? stored.alarm as number : null,
    sunrise: stored.sunrise === true,
    theme: THEMES.find(theme => theme === stored.theme) ?? "auto",
  };
}

const [preferences, update] = createSignal(read());

export { preferences };

/**
 * @description
 * Changes what the visitor chose.
 *
 * @param changes What changed.
 */
export function setPreferences(changes: Partial<TPreferences>): void {
  const changed = update(current => ({ ...current, ...changes }));

  try {
    localStorage.setItem(KEY, JSON.stringify(changed));
  }
  catch {
    // Remembered until the page is closed.
  }
}

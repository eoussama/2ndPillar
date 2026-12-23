import type { TFeedOptions } from "./feeds";
import { HABOUS_DEFAULT_CITY } from "@2ndpillar/adhan";
import { isLanguage, pickLanguage } from "./i18n";



/**
 * @description
 * What the visitor chose, which only their browser remembers: the options
 * of their calendar, whose language is also the one of the page.
 */
export type TPreferences = TFeedOptions;

const KEY = "2ndpillar";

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
  };
}

/**
 * @description
 * What the visitor chose.
 */
export const preferences: Readonly<TPreferences> = read();

/**
 * @description
 * Changes what the visitor chose.
 *
 * @param changes What changed.
 */
export function setPreferences(changes: Partial<TPreferences>): void {
  Object.assign(preferences, changes);

  try {
    localStorage.setItem(KEY, JSON.stringify(preferences));
  }
  catch {
    // Remembered until the page is closed.
  }
}

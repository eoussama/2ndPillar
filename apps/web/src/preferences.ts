import type { TChoice, TFeedOptions } from "./feeds";
import type { TPageLanguage } from "./i18n";
import type { TLink } from "./link";
import type { TTheme } from "./theme";
import { HABOUS_DEFAULT_CITY } from "@2ndpillar/adhan";
import { PRAYERS } from "@2ndpillar/core";
import { createSignal } from "solid-js";
import { isLanguage, pickLanguage } from "./i18n";
import { readLink, writeLink } from "./link";
import { isTheme } from "./theme";
import { getView } from "./view";



/**
 * @description
 * What the visitor chose, which only their browser remembers: the options
 * of their calendar, along with the language and the theme of the page.
 */
export type TPreferences = Omit<TFeedOptions, "lang"> & { lang: TPageLanguage; theme: TTheme };

/**
 * @description
 * What is remembered of it: the city is only there once one was picked, for the page to offer
 * to find it until then.
 */
type TSaved = Omit<TPreferences, "city"> & { city?: number };

const KEY = "2ndpillar:preferences";

/**
 * @description
 * Reads what the visitor chose earlier for the prayers that are not like the others.
 *
 * @param stored What was stored.
 * @returns What is valid of it, nothing when no prayer would be left.
 */
function readPrayers(stored: unknown): TPreferences["prayers"] {
  const choices: Record<string, unknown> = { ...(stored as object) };
  const isChoice = (choice: unknown): choice is TChoice => choice === null || choice === false || Number.isInteger(choice);
  const prayers = Object.fromEntries(PRAYERS.filter(id => isChoice(choices[id])).map(id => [id, choices[id]]));

  return PRAYERS.every(id => prayers[id] === false) ? {} : prayers as TPreferences["prayers"];
}

/**
 * @description
 * Reads what the visitor chose earlier.
 *
 * @returns The preferences, with default values for what is missing or not valid, except for the city.
 */
function read(): TSaved {
  let stored: Partial<Record<keyof TPreferences, unknown>> = {};

  try {
    // A widget is the same for everyone, whatever they chose on the website.
    stored = getView() === "widget" ? stored : JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  }
  catch {
    // The storage is blocked or was tampered with.
  }

  return {
    lang: isLanguage(stored.lang) ? stored.lang : pickLanguage(navigator.languages),
    city: Number.isInteger(stored.city) ? stored.city as number : undefined,
    alarm: Number.isInteger(stored.alarm) ? stored.alarm as number : null,
    prayers: readPrayers(stored.prayers),
    sunrise: stored.sunrise === true,
    theme: isTheme(stored.theme) ? stored.theme : "auto",
  };
}

const [saved, update] = createSignal(read());

const [linked, setLinked] = createSignal<TLink>(readLink());

/**
 * @description
 * Gets what the address of the page asks for, which only counts for this visit: it is never saved.
 *
 * @returns What it does.
 */
export { linked };

/**
 * @description
 * Gets what the page goes by: what the visitor chose, besides what its address asks for.
 *
 * @returns The preferences.
 */
export const preferences = (): TPreferences => ({ ...saved(), city: saved().city ?? HABOUS_DEFAULT_CITY, ...linked() });

/**
 * @description
 * Whether the city is the one the visitor picked, or the one the address of the page asks for,
 * rather than the default one.
 *
 * @returns Whether it is.
 */
export const hasCity = (): boolean => (linked().city ?? saved().city) !== undefined;

/**
 * @description
 * Does without some of what the address of the page asks for.
 *
 * @param names What to do without.
 */
export function leaveLink(names: string[]): void {
  writeLink(setLinked(current => Object.fromEntries(Object.entries(current).filter(([name]) => !names.includes(name)))));
}

/**
 * @description
 * Changes what the visitor chose.
 *
 * @param changes What changed.
 */
export function setPreferences(changes: Partial<TPreferences>): void {
  leaveLink(Object.keys(changes));

  const changed = update(current => ({ ...current, ...changes }));

  try {
    localStorage.setItem(KEY, JSON.stringify(changed));
  }
  catch {
    // Remembered until the page is closed.
  }
}

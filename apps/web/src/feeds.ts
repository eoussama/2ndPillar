import type { Language, TTimings } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import { PRAYERS } from "@2ndpillar/core";
import { getUrl } from "./url";



/**
 * @description
 * When to be reminded of a prayer: a number of minutes before it, null for no reminders, and false
 * for the calendar not to have the prayer at all.
 */
export type TChoice = TNullable<number> | false;

/**
 * @description
 * Options of the calendar of the prayer times.
 */
export type TFeedOptions = {

  /**
   * @description
   * Identifier of the city.
   */
  city: number;

  /**
   * @description
   * Language of the calendar.
   */
  lang: Language;

  /**
   * @description
   * Number of minutes before a prayer to be reminded of it, null for no reminders.
   */
  alarm: TNullable<number>;

  /**
   * @description
   * The prayers that don't go by it.
   */
  prayers: Partial<Record<keyof TTimings, TChoice>>;

  /**
   * @description
   * Whether to include the sunrise.
   */
  sunrise: boolean;
};

/**
 * @description
 * Gets what was chosen for a prayer.
 *
 * @param options The options of the calendar.
 * @param prayer The prayer.
 * @returns When to be reminded of it, which is the same as the others unless it has its own.
 */
export function getChoice(options: Pick<TFeedOptions, "alarm" | "prayers">, prayer: keyof TTimings): TChoice {
  const own = options.prayers[prayer];

  return own === undefined ? options.alarm : own;
}

/**
 * @description
 * Sums up when to be reminded of each prayer.
 *
 * @param options The options of the calendar.
 * @returns The parameters of the calendar, the shortest ones there are.
 */
function getReminders(options: TFeedOptions): { alarm: TNullable<number>; prayers: TNullable<string> } {
  const kept = PRAYERS.map(id => ({ id, choice: getChoice(options, id) })).filter(({ choice }) => choice !== false);
  const [first] = kept;

  if (kept.every(({ choice }) => choice === first.choice)) {
    return { alarm: first.choice as TNullable<number>, prayers: kept.length < PRAYERS.length ? kept.map(({ id }) => id).join(",") : null };
  }

  return { alarm: null, prayers: kept.map(({ id, choice }) => choice === null ? id : `${id}:${choice}`).join(",") };
}

/**
 * @description
 * Gets the address of the calendar of the prayer times.
 *
 * @param api The address of the API.
 * @param options The options of the calendar.
 * @returns The address, without the options that are left to their default value.
 */
export function getTimingsFeed(api: string, options: TFeedOptions): string {
  const { city, lang, sunrise } = options;

  return getUrl(api, "ical/timings.ics", { city, lang, ...getReminders(options), sunrise: sunrise || null }).href;
}

/**
 * @description
 * Gets the address of the calendar of the notable dates.
 *
 * @param api The address of the API.
 * @param lang The language of the calendar.
 * @returns The address.
 */
export function getEventsFeed(api: string, lang: Language): string {
  return getUrl(api, "ical/events.ics", { lang }).href;
}

/**
 * @description
 * Gets the address of the calendar of the days to fast.
 *
 * @param api The address of the API.
 * @param lang The language of the calendar.
 * @returns The address.
 */
export function getFastingFeed(api: string, lang: Language): string {
  return getUrl(api, "ical/fasting.ics", { lang }).href;
}

/**
 * @description
 * Turns the address of a calendar into one that opens the calendar application.
 *
 * @param feed The address of the calendar.
 * @returns The address.
 */
export function toWebcal(feed: string): string {
  return feed.replace(/^https?:/, "webcal:");
}

/**
 * @description
 * Turns the address of a calendar into one that adds it to Google Calendar.
 *
 * @param feed The address of the calendar.
 * @returns The address.
 */
export function toGoogle(feed: string): string {
  return `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(toWebcal(feed))}`;
}

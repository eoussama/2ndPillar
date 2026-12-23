import type { TDayTimings } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import { getDayTimes, toTimestamp } from "@2ndpillar/core";
import { API_URL } from "../config";
import { create, fillLanguages, find, quantity, t } from "../dom";
import { getEventsFeed, getTimingsFeed, toGoogle, toWebcal } from "../feeds";
import { isLanguage } from "../i18n";
import { preferences, setPreferences } from "../preferences";



/**
 * @description
 * The reminders to choose from, in minutes before the prayer.
 */
const REMINDERS = [0, 5, 10, 15, 30];

let day: TNullable<TDayTimings> = null;

/**
 * @description
 * Language of the calendar, the one of the page until another one is picked.
 */
let feedLang = preferences.lang;

/**
 * @description
 * Moves a time back.
 *
 * @param time The time, as HH:mm.
 * @param minutes The number of minutes.
 * @returns The time, as HH:mm.
 */
function moveBack(time: string, minutes: number): string {
  return new Date(toTimestamp(0, time, minutes) * 1_000).toISOString().slice(11, 16);
}

/**
 * @description
 * Shows what the day would look like in the calendar.
 *
 * @param timings The prayer times of the day, null when there are none, the last ones by default.
 */
export function renderPreview(timings: TNullable<TDayTimings> = day): void {
  day = timings;

  if (!day) {
    find("preview").replaceChildren();

    return;
  }

  const events = getDayTimes(day).filter(({ id }) => id !== "sunrise" || preferences.sunrise);

  find("preview").replaceChildren(...events.map(({ id, name, time }) => create(
    "li",
    { lang: feedLang, dir: feedLang === "ar" ? "rtl" : "ltr" },
    create("time", {}, time),
    create("strong", {}, name[feedLang]),
    ...(preferences.alarm === null || id === "sunrise"
      ? []
      : [create("small", { lang: preferences.lang, dir: "auto" }, t("previewReminder", { time: moveBack(time, preferences.alarm) }))]),
  )));
}

/**
 * @description
 * Gets the addresses of the calendars that were asked for.
 *
 * @returns The address of the prayer times and the one of the notable dates.
 */
function getFeeds() {
  return {
    timings: getTimingsFeed(API_URL, { ...preferences, lang: feedLang }),
    events: getEventsFeed(API_URL, feedLang),
  };
}

/**
 * @description
 * Points the buttons to the calendar that was asked for.
 */
export function renderFeed(): void {
  const { timings, events } = getFeeds();
  const reminder = find<HTMLSelectElement>("feed-alarm");

  find<HTMLSelectElement>("feed-lang").value = feedLang;
  find<HTMLInputElement>("feed-sunrise").checked = preferences.sunrise;

  reminder.replaceChildren(
    create("option", { value: "" }, t("reminderNone")),
    ...REMINDERS.map(count => create("option", { value: String(count) }, count ? t("reminderBefore", { time: quantity(count, "minute") }) : t("reminderAtTime"))),
  );
  reminder.value = String(preferences.alarm ?? "");

  find<HTMLAnchorElement>("feed-apple").href = toWebcal(timings);
  find<HTMLAnchorElement>("feed-google").href = toGoogle(timings);
  find<HTMLAnchorElement>("events-apple").href = toWebcal(events);
  find<HTMLAnchorElement>("events-google").href = toGoogle(events);
  find("feed-status").replaceChildren();

  renderPreview();
}

/**
 * @description
 * Follows the language of the page.
 */
export function resetFeedLanguage(): void {
  feedLang = preferences.lang;
}

/**
 * @description
 * Copies the address of a calendar, or shows it when the browser does not allow to.
 *
 * @param feed The address.
 * @returns A promise that resolves once it is copied or shown.
 */
async function copy(feed: string): Promise<void> {
  const status = find("feed-status");

  try {
    await navigator.clipboard.writeText(feed);
    status.textContent = t("copied");
  }
  catch {
    status.replaceChildren(`${t("copyFailed")} `, create("code", { dir: "ltr" }, feed));
  }
}

/**
 * @description
 * Lets the calendar be customized.
 */
export function startFeed(): void {
  const lang = find<HTMLSelectElement>("feed-lang");
  const reminder = find<HTMLSelectElement>("feed-alarm");
  const sunrise = find<HTMLInputElement>("feed-sunrise");

  fillLanguages(lang);

  lang.addEventListener("change", () => {
    if (isLanguage(lang.value)) {
      feedLang = lang.value;
      renderFeed();
    }
  });

  reminder.addEventListener("change", () => {
    setPreferences({ alarm: reminder.value === "" ? null : Number(reminder.value) });
    renderFeed();
  });

  sunrise.addEventListener("change", () => {
    setPreferences({ sunrise: sunrise.checked });
    renderFeed();
  });

  find("feed-copy").addEventListener("click", () => void copy(getFeeds().timings));
  find("events-copy").addEventListener("click", () => void copy(getFeeds().events));
}

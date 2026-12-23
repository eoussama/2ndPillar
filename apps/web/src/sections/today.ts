import type { TDayTimings, TNextPrayer } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import { getDayTimes, parseTimezone, SECONDS_PER_DAY } from "@2ndpillar/core";
import { tryCatch } from "@eoussama/core";
import { api } from "../api";
import { create, dateOf, duration, find, nameOf, showFailure, t } from "../dom";
import { preferences } from "../preferences";
import { setConverterDate } from "./calendar";
import { renderPreview } from "./feed";
import { setToday } from "./month";
import { createSection } from "./section";



/**
 * @description
 * How long a day that is already over is shown before it is loaded again, in milliseconds,
 * which is how long browsers reuse it for.
 */
const DAY_REUSE = 60_000;

/**
 * @description
 * How long before trying again to load what is missing, in milliseconds.
 */
const RETRY_DELAY = 60_000;

/**
 * @description
 * When things happen according to the clock of the device, which may be off.
 */
type TDeadlines = {

  /**
   * @description
   * When the next prayer is, null when it is not known.
   */
  prayer: TNullable<number>;

  /**
   * @description
   * When the day is over.
   */
  day: number;

  /**
   * @description
   * When to load the times again.
   */
  reload: number;
};

/**
 * @description
 * What the section shows, along with the city that was asked for and when it is outdated.
 */
type TToday = { city: number; today: TDayTimings; next: TNullable<TNextPrayer>; deadlines: TDeadlines };

/**
 * @description
 * When what is shown is outdated, undefined while it is being loaded.
 */
let deadlines: Pick<TDeadlines, "prayer" | "reload"> | undefined;

/**
 * @description
 * What was last loaded, undefined until something is.
 */
let last: TToday | undefined;

/**
 * @description
 * The failure that is on the page, by city and language, undefined when there is none.
 */
let failure: string | undefined;

let onNewDay: () => void = () => { };

/**
 * @description
 * Shows how long is left until the next prayer. The times are loaded
 * again once it is time, or once the day is over.
 */
function tick(): void {
  if (!deadlines) {
    return;
  }

  const now = Date.now();
  const { prayer, reload } = deadlines;

  if (prayer !== null && now < prayer) {
    find("next-left").textContent = t("timeLeft", { time: duration((prayer - now) / 1_000) });
  }

  if (now >= reload) {
    deadlines = undefined;
    refresh();
  }
}

/**
 * @description
 * Gets when what was loaded is outdated.
 *
 * @param day The prayer times of the day.
 * @param next The next prayer, null when it is not known.
 * @returns When it is.
 */
function getDeadlines(day: TDayTimings, next: TNullable<TNextPrayer>): TDeadlines {
  const now = Date.now();
  const midnight = day.date.timestamp + SECONDS_PER_DAY - (parseTimezone(day.timezone) ?? 0) * 60;

  // The next prayer tells how far off the clock of the device is.
  const current = next ? next.timestamp - next.secondsLeft : now / 1_000;

  const dayEnd = now + Math.max((midnight - current) * 1_000, DAY_REUSE);
  const prayer = next && now + next.secondsLeft * 1_000;

  return { prayer, day: dayEnd, reload: Math.min(prayer ?? now + RETRY_DELAY, dayEnd) };
}

/**
 * @description
 * Shows the prayer times of the day and the next prayer.
 *
 * @param data What was loaded.
 */
function show(data: TToday): void {
  const { today: day, next } = data;
  const { city, date } = day;
  const isToday = next?.date.timestamp === date.timestamp;

  const isNewDay = last !== undefined && last.today.date.timestamp !== date.timestamp;

  last = data;
  deadlines = data.deadlines;
  failure = undefined;

  find("city-name").textContent = nameOf(city.names);
  find("today-date").replaceChildren(
    create("strong", {}, `${nameOf(date.hijri.day.name)} ${dateOf(date.hijri)}`),
    create("span", {}, dateOf(date.gregorian)),
  );
  find("today-estimated").hidden = !date.estimated;

  find("next-left").textContent = "";
  find("next-name").textContent = next ? nameOf(next.name) : "—";
  find("next-time").textContent = next?.time ?? "";
  find("next-tomorrow").hidden = !next || isToday;

  find("times").replaceChildren(...getDayTimes(day).map(({ id, name, time }) => create(
    "li",
    { className: id === "sunrise" ? "minor" : isToday && id === next?.prayer ? "current" : "" },
    create("span", {}, nameOf(name)),
    create("time", {}, time),
  )));

  renderPreview(day);
  setConverterDate(date);
  setToday(date.gregorian.date);
  tick();

  if (isNewDay) {
    onNewDay();
  }
}

/**
 * @description
 * Shows that the times could not be loaded, unless the ones
 * that are already there are still right.
 *
 * @param retry What to do to try again.
 */
function fail(retry: () => void): void {
  const reload = Date.now() + RETRY_DELAY;
  const isSameCity = last?.city === preferences.city;

  if (last && isSameCity && Date.now() < last.deadlines.day) {
    const { prayer } = last.deadlines;
    const next = prayer !== null && Date.now() < prayer ? last.next : null;

    show({ ...last, next, deadlines: { ...last.deadlines, prayer: next && prayer, reload } });

    return;
  }

  deadlines = { prayer: null, reload };

  // Until the API answers again, nothing but the device knows which day it is.
  if (last && Date.now() >= last.deadlines.day) {
    setToday(null);
  }

  const current = `${preferences.city} ${preferences.lang}`;

  // Trying again by itself is not worth announcing the same failure every minute.
  if (failure === current) {
    return;
  }

  failure = current;

  if (!isSameCity) {
    find("city-name").textContent = "…";
  }

  find("next-left").textContent = "";
  find("next-name").textContent = "—";
  find("next-time").textContent = "";
  find("next-tomorrow").hidden = true;
  find("today-estimated").hidden = true;
  showFailure(find("today-date"), () => {
    failure = undefined;
    retry();
  });
  find("times").replaceChildren();
  renderPreview(null);
}

/**
 * @description
 * The prayer times of the day. The next prayer may be missing, such as after the last one of
 * a month when the following month is not published yet, which is no reason not to show them.
 */
export const today = createSection(
  async () => {
    const { city } = preferences;
    const [day, [, next]] = await Promise.all([api.today(city), tryCatch(api.next(city))]);

    return { city, today: day, next, deadlines: getDeadlines(day, next) };
  },
  show,
  (_, retry) => fail(retry),
);

/**
 * @description
 * Loads the times again, once the next prayer or the day is not the right one anymore.
 */
function refresh(): void {
  void today.load();
}

/**
 * @description
 * Keeps the countdown going.
 *
 * @param change What to do once the day that is shown is over.
 */
export function startCountdown(change: () => void): void {
  onNewDay = change;
  setInterval(tick, 1_000);

  // Timers are paused along with the page.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      tick();
    }
  });
}

import type { TTimingTable } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import {
  addMonths,
  DAY_TIMES,
  formatDate,
  FRIDAY,
  fromEpochDay,
  getDayTimes,
  getToday,
  GREGORIAN_MONTHS,
  parseTimezone,
  PRAYER_NAMES,
} from "@2ndpillar/core";
import { api, RequestError } from "../api";
import { create, find, nameOf, showFailure, t } from "../dom";
import { preferences } from "../preferences";
import { createSection } from "./section";



/**
 * @description
 * A month of the Gregorian calendar.
 */
type TTarget = { year: number; month: number };

/**
 * @description
 * The month that was asked for, undefined for the current one.
 */
let target: TTarget | undefined;

/**
 * @description
 * The month that is on the page, whether or not it could be loaded.
 */
let shown: TTarget = fromEpochDay(getToday());

/**
 * @description
 * The current date according to the API, as the clock of the device
 * may be off. Null until it is known.
 */
let today: TNullable<string> = null;

/**
 * @description
 * Shows the prayer times of a month.
 *
 * @param table The prayer times.
 */
function show(table: TTimingTable): void {
  const current = today ?? formatDate(fromEpochDay(getToday(parseTimezone(table.timezone) ?? 0)));
  const [first] = table.days;
  const last = table.days.at(-1);

  shown = { year: table.year, month: table.month.number };

  find("month-name").textContent = `${nameOf(table.month.name)} ${table.year}`;
  find("month-hijri").textContent = [...new Set([first, last].map(day => day && `${nameOf(day.date.hijri.month.name)} ${day.date.hijri.year}`))]
    .filter(Boolean)
    .join(" – ");
  find("month-city").textContent = nameOf(table.city.names);

  find("month-table").replaceChildren(create(
    "table",
    {},
    create("thead", {}, create(
      "tr",
      {},
      create("th", { scope: "col" }, t("day")),
      create("th", { scope: "col" }, t("hijri")),
      ...DAY_TIMES.map(id => create("th", { scope: "col" }, nameOf(PRAYER_NAMES[id]))),
    )),
    create("tbody", {}, ...table.days.map((day) => {
      const { gregorian, hijri } = day.date;
      const classes = [gregorian.date === current && "today", gregorian.day.weekDay === FRIDAY && "friday"];

      return create(
        "tr",
        { className: classes.filter(Boolean).join(" ") },
        create("th", { scope: "row" }, create("span", { className: "week-day" }, nameOf(gregorian.day.name)), ` ${gregorian.day.monthDay}`),
        create("td", {}, String(hijri.day.monthDay)),
        ...getDayTimes(day).map(({ id, time }) => create("td", { className: id === "sunrise" ? "minor" : "" }, time)),
      );
    })),
  ));
}

/**
 * @description
 * The prayer times of a month.
 */
export const month = createSection(
  async () => api.month(preferences.city, target?.year, target?.month),
  show,
  (error, retry) => {
    shown = target ?? fromEpochDay(getToday());

    find("month-name").textContent = `${nameOf(GREGORIAN_MONTHS[shown.month - 1])} ${shown.year}`;
    find("month-hijri").textContent = "";

    if (error instanceof RequestError && error.status === 404) {
      find("month-table").replaceChildren(create("p", { className: "failure", role: "alert" }, t("monthMissing")));
    }
    else {
      showFailure(find("month-table"), retry);
    }
  },
);

/**
 * @description
 * Marks the current date.
 *
 * @param date The Gregorian date (YYYY-MM-DD), null for the one of the device.
 */
export function setToday(date: TNullable<string>): void {
  if (date !== today) {
    today = date;
    month.render();
  }
}

/**
 * @description
 * Goes to another month.
 *
 * @param offset The number of months to move by.
 */
function move(offset: number): void {
  target = addMonths(target ?? shown, offset);
  void month.load();
}

/**
 * @description
 * Lets the month be changed and printed.
 */
export function startMonth(): void {
  find("month-previous").addEventListener("click", () => move(-1));
  find("month-next").addEventListener("click", () => move(1));
  find("month-print").addEventListener("click", () => print());
}

import type { TEvent, TTarikh } from "@2ndpillar/core";
import { Calendar, formatDate, HIJRI_MAX_YEAR, HIJRI_MIN_YEAR, HIJRI_MONTHS } from "@2ndpillar/core";
import { api, RequestError } from "../api";
import { create, dateOf, find, inSentence, nameOf, quantity, showFailure, t } from "../dom";
import { createSection } from "./section";



const EVENTS_COUNT = 6;

/**
 * @description
 * Shows how far an event is.
 *
 * @param days The number of days.
 * @returns The text.
 */
function getDistance(days: number): string {
  if (days === 0) {
    return t("isToday");
  }

  return days === 1 ? t("dayLeft") : t("timeLeft", { time: quantity(days, "day") });
}

/**
 * @description
 * The next notable dates.
 */
export const events = createSection(
  async () => {
    const isAhead = ({ daysLeft }: TEvent) => daysLeft >= 0;
    const current = await api.events();
    const upcoming = current.filter(isAhead);

    if (upcoming.length >= EVENTS_COUNT) {
      return upcoming.slice(0, EVENTS_COUNT);
    }

    return [...upcoming, ...await api.events(current[0].date.hijri.year + 1)].slice(0, EVENTS_COUNT);
  },
  result => find("events").replaceChildren(...result.map(({ name, date, daysLeft }) => create(
    "li",
    {},
    create("strong", {}, nameOf(name)),
    create("span", {}, `${dateOf(date.hijri)} · ${inSentence(date.gregorian.day.name)} ${dateOf(date.gregorian)}`),
    create("em", {}, getDistance(daysLeft)),
  ))),
  (_, retry) => showFailure(find("events"), retry),
);

let converted: { from: Calendar; result: TTarikh | null } | undefined;

/**
 * @description
 * Whether a date was entered, which is not to be replaced with the current one.
 */
let edited = false;

/**
 * @description
 * The latest conversion, the responses to the ones before it being ignored.
 */
let latest = 0;

/**
 * @description
 * Shows the converted date.
 */
function renderConversion(): void {
  const output = find("convert-result");

  output.replaceChildren();

  if (!converted) {
    return;
  }

  const { from, result } = converted;

  if (!result) {
    output.append(create("p", { className: "failure" }, t("convertFailed")));

    return;
  }

  const date = from === Calendar.Hijri ? result.gregorian : result.hijri;

  output.append(
    create("strong", {}, `${nameOf(date.day.name)} ${dateOf(date)}`),
    ...(result.estimated ? [create("small", {}, t("estimated"))] : []),
  );
}

/**
 * @description
 * Converts the date that was entered.
 *
 * @returns A promise that resolves once it is shown.
 */
async function convert(): Promise<void> {
  const from = find<HTMLInputElement>("from-hijri").checked ? Calendar.Hijri : Calendar.Gregorian;
  const read = (id: string) => Number(find<HTMLInputElement | HTMLSelectElement>(id).value);
  const date = from === Calendar.Hijri
    ? formatDate({ year: read("hijri-year"), month: read("hijri-month"), day: read("hijri-day") })
    : find<HTMLInputElement>("gregorian-date").value;

  if (!date) {
    return;
  }

  const current = ++latest;
  let conversion: typeof converted;

  try {
    conversion = { from, result: await api.convert(date, from) };
  }
  catch (error) {
    // The API explains what is wrong with a date, any other failure is not about it.
    if (error instanceof RequestError && error.status === 400) {
      conversion = { from, result: null };
    }
  }

  if (current !== latest) {
    return;
  }

  converted = conversion;

  if (converted) {
    renderConversion();
  }
  else {
    showFailure(find("convert-result"), () => void convert());
  }
}

/**
 * @description
 * Shows the fields of the calendar to convert from.
 */
function renderFields(): void {
  const isHijri = find<HTMLInputElement>("from-hijri").checked;

  find<HTMLFieldSetElement>("hijri-fields").hidden = !isHijri;
  find<HTMLFieldSetElement>("hijri-fields").disabled = !isHijri;
  find<HTMLFieldSetElement>("gregorian-fields").hidden = isHijri;
  find<HTMLFieldSetElement>("gregorian-fields").disabled = isHijri;
}

/**
 * @description
 * Shows the converter in the language of the page.
 */
export function renderConverter(): void {
  const month = find<HTMLSelectElement>("hijri-month");
  const { value } = month;

  month.replaceChildren(...HIJRI_MONTHS.map((name, index) => create("option", { value: String(index + 1) }, nameOf(name))));
  month.value = value || "1";
  renderConversion();
}

/**
 * @description
 * Lets dates be converted, starting with the current one unless another was entered.
 *
 * @param date The current date.
 */
export function setConverterDate(date: TTarikh): void {
  if (edited || converted) {
    return;
  }

  const { hijri, gregorian } = date;

  find<HTMLInputElement>("gregorian-date").value = gregorian.date;
  find<HTMLInputElement>("hijri-day").value = String(hijri.day.monthDay);
  find<HTMLSelectElement>("hijri-month").value = String(hijri.month.number);
  find<HTMLInputElement>("hijri-year").value = String(hijri.year);
}

/**
 * @description
 * Lets dates be converted.
 */
export function startConverter(): void {
  const year = find<HTMLInputElement>("hijri-year");

  year.min = String(HIJRI_MIN_YEAR);
  year.max = String(HIJRI_MAX_YEAR);

  for (const id of ["from-hijri", "from-gregorian"]) {
    find(id).addEventListener("change", () => {
      renderFields();
      latest++;
      converted = undefined;
      renderConversion();
    });
  }

  find("converter").addEventListener("input", ({ target }) => {
    edited ||= !(target instanceof HTMLInputElement && target.type === "radio");
  });

  find("converter").addEventListener("submit", (event) => {
    event.preventDefault();
    void convert();
  });

  renderFields();
}

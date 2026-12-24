import type { TDateParts, TEvent, TTarikh } from "@2ndpillar/core";
import type { TTodayQuery } from "../state/today";
import { Calendar, civilToEpochDay, formatDate, fromEpochDay, getMonthLength, getToday, GREGORIAN_MONTHS, HIJRI_MAX_YEAR, HIJRI_MIN_YEAR, HIJRI_MONTHS } from "@2ndpillar/core";
import { createEffect, createSignal, For, Show } from "solid-js";
import { api, RequestError } from "../api";
import { createQuery } from "../state/query";
import { comma, dateOf, inSentence, nameOf, quantity, t } from "../text";
import { Failure, Loaded, Section, Star } from "./ui";



const EVENTS_COUNT = 6;

/**
 * @description
 * Loads the next notable dates.
 *
 * @returns The dates.
 */
async function fetchEvents(): Promise<TEvent[]> {
  const current = await api.events();
  const upcoming = current.filter(({ daysLeft }) => daysLeft >= 0);

  if (upcoming.length >= EVENTS_COUNT) {
    return upcoming.slice(0, EVENTS_COUNT);
  }

  return [...upcoming, ...await api.events(current[0].date.hijri.year + 1)].slice(0, EVENTS_COUNT);
}

/**
 * @description
 * Tells how far an event is.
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
 * What can be converted from each calendar: the names of its months, and the years the
 * API knows about.
 */
const CALENDARS = {
  [Calendar.Gregorian]: {
    months: GREGORIAN_MONTHS,
    years: [HIJRI_MIN_YEAR, HIJRI_MAX_YEAR].map(year => fromEpochDay(civilToEpochDay(year, 6, 1)).year),
  },
  [Calendar.Hijri]: { months: HIJRI_MONTHS, years: [HIJRI_MIN_YEAR, HIJRI_MAX_YEAR] },
};

/**
 * @description
 * Counts the days a month may have. A Hijri one has 29 or 30 of them, which the API knows.
 *
 * @param calendar The calendar.
 * @param date The year and the month.
 * @returns The number of days.
 */
function countDays(calendar: Calendar, date: Pick<TDateParts, "year" | "month">): number {
  return calendar === Calendar.Hijri ? 30 : getMonthLength(date.year, date.month);
}

/**
 * @description
 * Converts a date from a calendar to the other.
 *
 * @param props Its properties.
 * @param props.today The prayer times of the day, which it starts with.
 * @returns The converter.
 */
function Converter(props: { today: TTodayQuery }) {
  const [from, setFrom] = createSignal(Calendar.Gregorian);

  // What was entered and in which calendar, undefined for the current date.
  const [entered, setEntered] = createSignal<{ date: TDateParts; from: Calendar }>();

  const toParts = (date: TTarikh | undefined, calendar: Calendar): TDateParts | undefined => {
    const detail = date?.[calendar];

    return detail && { year: detail.year, month: detail.month.number, day: detail.day.monthDay };
  };

  // The current date is already known in both calendars, unless the times of the day are missing:
  // the one of the device is converted then.
  const converted = createQuery(() => {
    const source = entered() ?? (props.today.error() && { date: fromEpochDay(getToday()), from: Calendar.Gregorian });

    return source ? { date: formatDate(source.date), from: source.from } : props.today.data()?.day.date ?? null;
  }, async source => "from" in source ? api.convert(source.date, source.from) : source);

  // The date in the calendar to convert from, which may not be the one it was entered in.
  const parts = () => {
    const source = entered();

    return source?.from === from() ? source.date : toParts(converted.data() ?? props.today.data()?.day.date, from());
  };

  // The API explains what is wrong with a date, any other failure is not about it.
  const isInvalid = () => {
    const error = converted.error();

    return error instanceof RequestError && error.status === 400;
  };

  const update = (changes: Partial<TDateParts>) => {
    const current = parts();

    if (current) {
      const changed = { ...current, ...changes };

      setEntered({ date: { ...changed, day: Math.min(changed.day, countDays(from(), changed)) }, from: from() });
    }
  };

  // Picking the other calendar goes on with the same date, unless it could not be converted, which
  // may only be known once the calendar is picked.
  createEffect(() => {
    const source = entered();

    return converted.error() !== undefined && source !== undefined && source.from !== from();
  }, (isLost) => {
    if (isLost) {
      setEntered(undefined);
    }
  });

  const days = () => {
    const current = parts();

    return Array.from({ length: current ? countDays(from(), current) : 0 }, (_, index) => index + 1);
  };

  const years = () => CALENDARS[from()].years;

  const result = () => {
    const other = converted.data()?.[from() === Calendar.Hijri ? Calendar.Gregorian : Calendar.Hijri];

    return other && `${nameOf(other.day.name)} ${dateOf(other)}`;
  };

  return (
    <form id="converter" onSubmit={event => event.preventDefault()}>
      <h3 id="converter-title">{t("convertLabel")}</h3>

      <div class="segments" role="radiogroup" aria-labelledby="converter-title">
        <label>
          <input id="from-gregorian" type="radio" name="from" checked={from() === Calendar.Gregorian} onChange={() => setFrom(Calendar.Gregorian)} />
          <span>{t("fromGregorian")}</span>
        </label>
        <label>
          <input id="from-hijri" type="radio" name="from" checked={from() === Calendar.Hijri} onChange={() => setFrom(Calendar.Hijri)} />
          <span>{t("fromHijri")}</span>
        </label>
      </div>

      <Show when={parts()}>
        {current => (
          <div class="fields">
            <select id="convert-day" class="grid" value={current().day} aria-label={t("day")} onChange={({ currentTarget }) => update({ day: Number(currentTarget.value) })}>
              <For each={days()}>{day => <option value={day}>{day}</option>}</For>
            </select>
            <select id="convert-month" value={current().month} aria-label={t("month")} onChange={({ currentTarget }) => update({ month: Number(currentTarget.value) })}>
              <For each={CALENDARS[from()].months} keyed={false}>{(month, index) => <option value={index + 1}>{nameOf(month())}</option>}</For>
            </select>
            <span class="stepper">
              <button type="button" tabindex="-1" aria-hidden="true" disabled={current().year <= years()[0]} onClick={() => update({ year: current().year - 1 })}><i class="icon back" /></button>
              <input id="convert-year" type="number" inputmode="numeric" min={years()[0]} max={years()[1]} aria-label={t("year")} value={current().year} onChange={({ currentTarget }) => update({ year: Number(currentTarget.value) })} />
              <button type="button" tabindex="-1" aria-hidden="true" disabled={current().year >= years()[1]} onClick={() => update({ year: current().year + 1 })}><i class="icon forward" /></button>
            </span>
          </div>
        )}
      </Show>

      <div id="convert-result" role="status">
        <Show when={isInvalid()}><p class="failure">{t("convertFailed")}</p></Show>
        <Show when={converted.error() && !isInvalid()}><Failure retry={converted.retry} /></Show>
        <Show when={result()} keyed>{text => <p class="lead">{text}</p>}</Show>
        <Show when={converted.data()?.estimated}><small>{t("estimated")}</small></Show>
      </div>
    </form>
  );
}

/**
 * @description
 * The next notable dates, along with a converter.
 *
 * @param props Its properties.
 * @param props.today The prayer times of the day.
 * @returns The part of the page.
 */
export function Hijri(props: { today: TTodayQuery }) {
  const events = createQuery(() => props.today.days(), fetchEvents);

  return (
    <Section id="calendar" title={t("calendar")}>
      <div class="columns">
        <div>
          <h3>{t("eventsLabel")}</h3>
          <Loaded query={events}>
            {data => (
              <ol id="events">
                <For each={data()}>
                  {(event, index) => (
                    <li style={{ "--i": index() }}>
                      <Star />
                      <strong>{nameOf(event.name)}</strong>
                      {" "}
                      <em>{getDistance(event.daysLeft)}</em>
                      <small>{`${dateOf(event.date.hijri)}${comma()}${inSentence(event.date.gregorian.day.name)} ${dateOf(event.date.gregorian)}`}</small>
                    </li>
                  )}
                </For>
              </ol>
            )}
          </Loaded>
        </div>
        <Converter today={props.today} />
      </div>
      <p class="note">{t("calendarText")}</p>
    </Section>
  );
}

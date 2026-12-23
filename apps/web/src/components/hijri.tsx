import type { TEvent } from "@2ndpillar/core";
import type { TTodayQuery } from "../state/today";
import { Calendar, formatDate, HIJRI_MAX_YEAR, HIJRI_MIN_YEAR, HIJRI_MONTHS } from "@2ndpillar/core";
import { createSignal, For, Show } from "solid-js";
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
 * Converts a date from a calendar to the other.
 *
 * @param props Its properties.
 * @param props.today The prayer times of the day, which it starts with.
 * @returns The converter.
 */
function Converter(props: { today: TTodayQuery }) {
  const [from, setFrom] = createSignal(Calendar.Gregorian);

  // What was entered, undefined for the current date.
  const [gregorian, setGregorian] = createSignal<string>();
  const [hijri, setHijri] = createSignal<{ year: number; month: number; day: number }>();

  const date = () => props.today.data()?.day.date;
  const gregorianDate = () => gregorian() ?? date()?.gregorian.date ?? "";

  const hijriDate = () => {
    const current = date()?.hijri;

    return hijri() ?? { year: current?.year ?? 0, month: current?.month.number ?? 1, day: current?.day.monthDay ?? 1 };
  };

  const value = () => from() === Calendar.Gregorian ? gregorianDate() : hijriDate().year > 0 ? formatDate(hijriDate()) : "";

  const converted = createQuery(() => value() ? { date: value(), from: from() } : null, async source => api.convert(source.date, source.from));

  // The API explains what is wrong with a date, any other failure is not about it.
  const isInvalid = () => {
    const error = converted.error();

    return error instanceof RequestError && error.status === 400;
  };

  const change = (changes: Partial<ReturnType<typeof hijriDate>>) => setHijri({ ...hijriDate(), ...changes });

  return (
    <form id="converter" onSubmit={event => event.preventDefault()}>
      <h3>{t("convertLabel")}</h3>

      <div class="options">
        <label class="check">
          <input id="from-gregorian" type="radio" name="from" checked={from() === Calendar.Gregorian} onChange={() => setFrom(Calendar.Gregorian)} />
          <span>{t("fromGregorian")}</span>
        </label>
        <label class="check">
          <input id="from-hijri" type="radio" name="from" checked={from() === Calendar.Hijri} onChange={() => setFrom(Calendar.Hijri)} />
          <span>{t("fromHijri")}</span>
        </label>
      </div>

      <Show
        when={from() === Calendar.Hijri}
        fallback={<input id="gregorian-date" type="date" aria-label={t("fromGregorian")} value={gregorianDate()} onChange={({ currentTarget }) => setGregorian(currentTarget.value)} />}
      >
        <div class="options">
          <input id="hijri-day" type="number" inputmode="numeric" min="1" max="30" aria-label={t("day")} value={hijriDate().day} onChange={({ currentTarget }) => change({ day: Number(currentTarget.value) })} />
          <select id="hijri-month" value={hijriDate().month} aria-label={t("month")} onChange={({ currentTarget }) => change({ month: Number(currentTarget.value) })}>
            <For each={HIJRI_MONTHS}>
              {(name, index) => <option value={index() + 1}>{nameOf(name)}</option>}
            </For>
          </select>
          <input id="hijri-year" type="number" inputmode="numeric" min={HIJRI_MIN_YEAR} max={HIJRI_MAX_YEAR} aria-label={t("year")} value={hijriDate().year} onChange={({ currentTarget }) => change({ year: Number(currentTarget.value) })} />
        </div>
      </Show>

      <div id="convert-result" role="status">
        <Show when={isInvalid()}><p class="failure">{t("convertFailed")}</p></Show>
        <Show when={converted.error() && !isInvalid()}><Failure retry={converted.retry} /></Show>
        <Show when={converted.data()}>
          {(result) => {
            const other = () => from() === Calendar.Hijri ? result().gregorian : result().hijri;

            return (
              <>
                <p class="lead">{`${nameOf(other().day.name)} ${dateOf(other())}`}</p>
                <Show when={result().estimated}><small>{t("estimated")}</small></Show>
              </>
            );
          }}
        </Show>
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
                  {event => (
                    <li>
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

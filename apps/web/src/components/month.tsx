import type { TTimingTable } from "@2ndpillar/core";
import type { TPageLanguage } from "../i18n";
import type { TTodayQuery } from "../state/today";
import { addMonths, DAY_TIMES, formatDate, FRIDAY, fromEpochDay, getDayTimes, getToday, GREGORIAN_MONTHS, parseTimezone, PRAYER_NAMES } from "@2ndpillar/core";
import { createSignal, flush, For } from "solid-js";
import { api } from "../api";
import { getDirection, PAGE_LANGUAGES, translate } from "../i18n";
import { preferences } from "../preferences";
import { createQuery } from "../state/query";
import { lang, nameOf, t } from "../text";
import { LanguageSelect, Loaded, Section } from "./ui";



/**
 * @description
 * The months the API may know about, counted from the current one.
 */
const REACH = { before: -24, after: 12 };

/**
 * @description
 * The prayer times of a month, which can be changed and printed.
 *
 * @param props Its properties.
 * @param props.today The prayer times of the day.
 * @returns The part of the page.
 */
export function Month(props: { today: TTodayQuery }) {
  // The month that was asked for, undefined for the current one.
  const [target, setTarget] = createSignal<{ year: number; month: number }>();

  // The language to print in, the one of the page until another one is picked.
  const [picked, setPicked] = createSignal<{ page: TPageLanguage; print: TPageLanguage }>();
  const [isPrinting, setPrinting] = createSignal(false);

  const printLang = () => {
    const choice = picked();

    return choice?.page === lang() ? choice.print : lang();
  };

  // The language of the table, which is only the one to print in for as long as it takes.
  const tableLang = () => isPrinting() ? printLang() : lang();
  const name = (names: Parameters<typeof nameOf>[0]) => nameOf(names, tableLang());

  const printTable = () => {
    setPrinting(true);
    flush();
    addEventListener("afterprint", () => setPrinting(false), { once: true });
    print();
  };

  const table = createQuery(
    // The current month is another one once the day changes.
    () => ({ city: preferences().city, year: target()?.year, month: target()?.month, days: props.today.days() }),
    async ({ city, year, month }) => api.month(city, year, month),
  );

  // The month the table is about, undefined for as long as there is none.
  const loaded = () => {
    const data = table.data();

    return data && { year: data.year, month: data.month.number };
  };

  // The month that was picked, whether or not it is there yet.
  const shown = () => target() ?? loaded() ?? fromEpochDay(getToday());

  // The table stays until the picked month is there, and so does its title for it to be printed.
  const titled = () => loaded() ?? shown();
  const isLate = () => titled().month !== shown().month || titled().year !== shown().year;

  // The links may go past what the API knows about, which the list follows.
  const years = () => {
    const today = fromEpochDay(getToday());
    const [first, last] = [REACH.before, REACH.after].map(offset => addMonths(today, offset).year);
    const start = Math.min(first, shown().year);

    return Array.from({ length: Math.max(last, shown().year) - start + 1 }, (_, index) => start + index);
  };

  // The current date according to the API, as the clock of the device may be off.
  const current = () => props.today.data()?.day.date.gregorian.date
    ?? formatDate(fromEpochDay(getToday(parseTimezone(table.data()?.timezone ?? "") ?? 0)));

  const nameHijri = ({ days }: TTimingTable) => {
    const names = [days[0], days.at(-1)].map(day => day && `${name(day.date.hijri.month.name)} ${day.date.hijri.year}`);

    return [...new Set(names)].filter(Boolean).join(" – ");
  };

  const move = (offset: number) => setTarget(addMonths(shown(), offset));
  const pick = (changes: { year?: number; month?: number }) => setTarget({ year: shown().year, month: shown().month, ...changes });

  return (
    <Section id="month" title={t("monthLabel")}>
      <div class="month-head" lang={tableLang()} dir={getDirection(tableLang())}>
        <div class="turn">
          <button id="month-previous" type="button" class="link back" onClick={() => move(-1)}><span>{t("previousMonth")}</span></button>
          <span class="pick">
            <select id="month-pick" value={shown().month} aria-label={t("month")} onChange={({ currentTarget }) => pick({ month: Number(currentTarget.value) })}>
              <For each={GREGORIAN_MONTHS} keyed={false}>{(month, index) => <option value={index + 1}>{nameOf(month())}</option>}</For>
            </select>
            <select id="year-pick" value={shown().year} aria-label={t("year")} onChange={({ currentTarget }) => pick({ year: Number(currentTarget.value) })}>
              <For each={years()}>{year => <option value={year}>{year}</option>}</For>
            </select>
          </span>
          <button id="month-next" type="button" class="link forward" onClick={() => move(1)}><span>{t("nextMonth")}</span></button>
        </div>
        <span class="print">
          <button id="month-print" type="button" class="link" onClick={printTable}>{t("print")}</button>
          <LanguageSelect id="print-lang" names={PAGE_LANGUAGES} value={printLang()} label={t("printLanguage")} onPick={print => setPicked({ page: lang(), print })} />
        </span>
        <p class="lead">
          <strong id="month-name" class="print-only">{`${name(GREGORIAN_MONTHS[titled().month - 1])} ${titled().year}`}</strong>
          {" "}
          <span class="print-only">{table.data() ? name(table.data()!.city.names) : ""}</span>
          <span id="month-hijri">{table.data() ? nameHijri(table.data()!) : ""}</span>
        </p>
      </div>

      <div id="month-table" class={["scroll", { late: isLate() }]} tabindex="0" role="region" aria-labelledby="month-title" lang={tableLang()} dir={getDirection(tableLang())}>
        <Loaded query={table} missing={t("monthMissing")}>
          {data => (
            <table>
              <thead>
                <tr>
                  <th scope="col">{translate(tableLang(), "day")}</th>
                  <th scope="col">{translate(tableLang(), "hijri")}</th>
                  <For each={DAY_TIMES}>{id => <th scope="col">{name(PRAYER_NAMES[id])}</th>}</For>
                </tr>
              </thead>
              <tbody>
                <For each={data().days} keyed={day => day.date.gregorian.date}>
                  {(day, index) => (
                    <tr style={{ "--i": index() }} class={{ today: day().date.gregorian.date === current(), friday: day().date.gregorian.day.weekDay === FRIDAY }}>
                      <th scope="row">
                        <span class="week-day">{name(day().date.gregorian.day.name)}</span>
                        {` ${day().date.gregorian.day.monthDay}`}
                      </th>
                      <td>{day().date.hijri.day.monthDay}</td>
                      <For each={getDayTimes(day())} keyed={time => time.id}>
                        {time => <td class={{ minor: time().id === "sunrise" }}>{time().time}</td>}
                      </For>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          )}
        </Loaded>
      </div>
      <p class="print-only note" lang={tableLang()} dir={getDirection(tableLang())}>{translate(tableLang(), "credits")}</p>
    </Section>
  );
}

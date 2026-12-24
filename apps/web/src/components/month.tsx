import type { TTimingTable } from "@2ndpillar/core";
import type { TPageLanguage } from "../i18n";
import type { TTodayQuery } from "../state/today";
import { DAY_TIMES, formatDate, FRIDAY, fromEpochDay, fromMonthIndex, getDayTimes, getToday, GREGORIAN_MONTHS, parseTimezone, PRAYER_NAMES, toMonthIndex } from "@2ndpillar/core";
import { createMemo, createSignal, flush, For } from "solid-js";
import { api } from "../api";
import { getDirection, PAGE_LANGUAGES, translate } from "../i18n";
import { preferences } from "../preferences";
import { createQuery } from "../state/query";
import { lang, nameOf, t } from "../text";
import { LanguageSelect, Loaded, Section } from "./ui";



/**
 * @description
 * The months to offer when the API could not list the ones it has, counted from the current one.
 */
const REACH = { before: 24, after: 12 };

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

  // A month may have been published once the day changes.
  const available = createQuery(() => props.today.days(), async () => api.months());

  // The months to pick from, by index and in order. The shown one is always part of them.
  const months = createMemo(() => {
    const today = fromEpochDay(getToday());
    const listed = available.error()
      ? Array.from({ length: REACH.before + REACH.after + 1 }, (_, index) => toMonthIndex(today.year, today.month) - REACH.before + index)
      : available.data()?.map(({ year, month }) => toMonthIndex(year, month.number)) ?? [];

    return [...new Set([...listed, toMonthIndex(shown().year, shown().month)])].sort((a, b) => a - b);
  });

  const years = () => [...new Set(months().map(index => fromMonthIndex(index).year))];
  const monthsOf = (year: number) => months().map(fromMonthIndex).filter(date => date.year === year).map(({ month }) => month);

  // The closest months there are before and after the shown one, undefined when there is none.
  const shownIndex = () => toMonthIndex(shown().year, shown().month);
  const previous = () => months().findLast(index => index < shownIndex());
  const next = () => months().find(index => index > shownIndex());

  // The current date according to the API, as the clock of the device may be off.
  const current = () => props.today.data()?.day.date.gregorian.date
    ?? formatDate(fromEpochDay(getToday(parseTimezone(table.data()?.timezone ?? "") ?? 0)));

  const nameHijri = ({ days }: TTimingTable) => {
    const names = [days[0], days.at(-1)].map(day => day && `${name(day.date.hijri.month.name)} ${day.date.hijri.year}`);

    return [...new Set(names)].filter(Boolean).join(" – ");
  };

  const goTo = (index = shownIndex()) => setTarget(fromMonthIndex(index));

  // The same month of another year, or the closest one that year has.
  const goToYear = (year: number) => {
    const { month } = shown();
    const [closest] = monthsOf(year).sort((a, b) => Math.abs(a - month) - Math.abs(b - month));

    setTarget({ year, month: closest });
  };

  return (
    <Section id="month" title={t("monthLabel")}>
      <div class="month-head" lang={tableLang()} dir={getDirection(tableLang())}>
        <div class="turn">
          <button id="month-previous" type="button" class="link back" disabled={previous() === undefined} onClick={() => goTo(previous())}><span>{t("previousMonth")}</span></button>
          <span class="pick">
            <select id="month-pick" value={shown().month} aria-label={t("month")} onChange={({ currentTarget }) => goTo(toMonthIndex(shown().year, Number(currentTarget.value)))}>
              <For each={monthsOf(shown().year)}>{month => <option value={month}>{nameOf(GREGORIAN_MONTHS[month - 1])}</option>}</For>
            </select>
            <select id="year-pick" value={shown().year} aria-label={t("year")} onChange={({ currentTarget }) => goToYear(Number(currentTarget.value))}>
              <For each={years()}>{year => <option value={year}>{year}</option>}</For>
            </select>
          </span>
          <button id="month-next" type="button" class="link forward" disabled={next() === undefined} onClick={() => goTo(next())}><span>{t("nextMonth")}</span></button>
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

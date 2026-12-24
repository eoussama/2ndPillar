import type { TPrayerTimes, TTimingTable } from "@2ndpillar/core";
import type { TTodayQuery } from "../state/today";
import { HABOUS_REACH } from "@2ndpillar/adhan";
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
 * Gets the current month, according to the device.
 *
 * @returns The index of the month.
 */
function getThisMonth(): number {
  const { year, month } = fromEpochDay(getToday());

  return toMonthIndex(year, month);
}

/**
 * @description
 * The prayer times of a month, which can be changed and printed.
 *
 * @param props Its properties.
 * @param props.today The prayer times of the day.
 * @returns The part of the page.
 */
export function Month(props: { today: TTodayQuery }) {
  // The month that was asked for, undefined for the current one. Months are told by their index.
  const [target, setTarget] = createSignal<number>();

  // The language to print in, the one of the page until another one is picked for it.
  const [printLang, setPrintLang] = createSignal(lang);
  const [isPrinting, setPrinting] = createSignal(false);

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
    () => ({ city: preferences().city, month: target(), days: props.today.days() }),
    async ({ city, month }) => api.month(city, month === undefined ? undefined : fromMonthIndex(month)),
  );

  // The month the table is about, undefined for as long as there is none.
  const loaded = () => {
    const data = table.data();

    return data && toMonthIndex(data.year, data.month.number);
  };

  // The month that was picked, whether or not it is there yet.
  const shown = () => target() ?? loaded() ?? getThisMonth();

  // The table stays until the picked month is there, and so does its title for it to be printed.
  const titled = () => loaded() ?? shown();
  const isLate = () => titled() !== shown();

  const title = () => {
    const { year, month } = fromMonthIndex(titled());

    return `${name(GREGORIAN_MONTHS[month - 1])} ${year}`;
  };

  // A month may have been published once the day changes.
  const available = createQuery(() => props.today.days(), async () => api.months());

  // The months to pick from, in order. The shown one is always part of them. All the ones that may
  // be published are offered when the API could not list the ones it has.
  const months = createMemo(() => {
    const listed = available.error()
      ? Array.from({ length: HABOUS_REACH.before + 1 + HABOUS_REACH.after }, (_, index) => getThisMonth() - HABOUS_REACH.before + index)
      : available.data()?.map(({ year, month }) => toMonthIndex(year, month.number)) ?? [];

    return [...new Set([...listed, shown()])].sort((a, b) => a - b);
  });

  const picked = () => fromMonthIndex(shown());
  const years = () => [...new Set(months().map(index => fromMonthIndex(index).year))];
  const monthsOf = (year: number) => months().filter(index => fromMonthIndex(index).year === year);

  // The closest months there are before and after the shown one, undefined when there is none.
  const previous = () => months().findLast(index => index < shown());
  const next = () => months().find(index => index > shown());

  // The current date according to the API, as the clock of the device may be off.
  const isToday = ({ date }: TPrayerTimes, { timezone }: TTimingTable) =>
    date.gregorian.date === (props.today.data()?.day.date.gregorian.date ?? formatDate(fromEpochDay(getToday(parseTimezone(timezone) ?? 0))));

  const nameHijri = ({ days }: TTimingTable) => {
    const names = [days[0], days.at(-1)].map(day => day && `${name(day.date.hijri.month.name)} ${day.date.hijri.year}`);

    return [...new Set(names)].join(" – ");
  };

  // The same month of another year, or the closest one that year has.
  const goToYear = (year: number) => {
    const same = toMonthIndex(year, picked().month);

    setTarget(monthsOf(year).sort((a, b) => Math.abs(a - same) - Math.abs(b - same))[0]);
  };

  return (
    <Section id="month" title={t("monthLabel")}>
      <div class="month-head" lang={tableLang()} dir={getDirection(tableLang())}>
        <div class="turn">
          <button id="month-previous" type="button" class="link" disabled={previous() === undefined} onClick={() => setTarget(previous())}>
            <i class="icon back" aria-hidden="true" />
            <span>{t("previousMonth")}</span>
          </button>
          <span class="pick">
            <select id="month-pick" value={picked().month} aria-label={t("month")} onChange={({ currentTarget }) => setTarget(toMonthIndex(picked().year, Number(currentTarget.value)))}>
              <For each={monthsOf(picked().year).map(index => fromMonthIndex(index).month)}>{month => <option value={month}>{nameOf(GREGORIAN_MONTHS[month - 1])}</option>}</For>
            </select>
            <select id="year-pick" value={picked().year} aria-label={t("year")} onChange={({ currentTarget }) => goToYear(Number(currentTarget.value))}>
              <For each={years()}>{year => <option value={year}>{year}</option>}</For>
            </select>
          </span>
          <button id="month-next" type="button" class="link" disabled={next() === undefined} onClick={() => setTarget(next())}>
            <span>{t("nextMonth")}</span>
            <i class="icon forward" aria-hidden="true" />
          </button>
        </div>
        <span class="print">
          <button id="month-print" type="button" class="link" onClick={printTable}>{t("print")}</button>
          <LanguageSelect id="print-lang" names={PAGE_LANGUAGES} value={printLang()} label={t("printLanguage")} onPick={setPrintLang} />
        </span>
        <p class="lead">
          <strong id="month-name" class="print-only">{title()}</strong>
          {" "}
          <span class="print-only">{table.data() ? name(table.data()!.city.names) : ""}</span>
          <span id="month-hijri">{table.data() ? nameHijri(table.data()!) : ""}</span>
        </p>
      </div>

      <div id="month-table" class={["scroll", { late: isLate() }]} tabindex="0" role="region" aria-labelledby="month-name" lang={tableLang()} dir={getDirection(tableLang())}>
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
                    <tr style={{ "--i": index() }} class={{ today: isToday(day(), data()), friday: day().date.gregorian.day.weekDay === FRIDAY }}>
                      <th scope="row" aria-current={isToday(day(), data()) ? "date" : undefined}>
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

      {/* Tells who cannot see the table that it is about another month. */}
      <p class="unseen" role="status">{target() === undefined || isLate() ? "" : title()}</p>
    </Section>
  );
}

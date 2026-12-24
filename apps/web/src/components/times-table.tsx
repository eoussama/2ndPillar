import type { TPrayerTimes } from "@2ndpillar/core";
import type { JSX } from "@solidjs/web";
import type { TPageLanguage } from "../i18n";
import { DAY_TIMES, FRIDAY, getDayTimes, PRAYER_NAMES } from "@2ndpillar/core";
import { createSignal, flush, For, Show } from "solid-js";
import { PAGE_LANGUAGES } from "../i18n";
import { lang, nameOf, t } from "../text";
import { LanguageSelect } from "./ui";



/**
 * @description
 * What prints a part of the page on its own, in the language that is picked for it.
 */
export type TPrinting = ReturnType<typeof createPrinting>;

/**
 * @description
 * Keeps the language to print a part of the page in, and whether it is being printed.
 *
 * @returns What prints it.
 */
export function createPrinting() {
  // The one of the page until another one is picked for it.
  const [picked, pick] = createSignal(lang);
  const [isPrinting, setPrinting] = createSignal(false);

  return {
    picked,
    pick,
    isPrinting,

    // The language of the part, which is only the one to print in for as long as it takes.
    lang: () => isPrinting() ? picked() : lang(),

    print: () => {
      setPrinting(true);
      flush();
      addEventListener("afterprint", () => setPrinting(false), { once: true });
      print();
    },
  };
}

/**
 * @description
 * A button that prints a part of the page, along with the language to print it in.
 *
 * @param props Its properties.
 * @param props.id What its identifiers start with.
 * @param props.printing What prints the part.
 * @returns The button and the list of languages.
 */
export function PrintButton(props: { id: string; printing: TPrinting }) {
  return (
    <span class="print">
      <button id={`${props.id}-print`} type="button" class="link" onClick={() => props.printing.print()}>{t("print")}</button>
      <LanguageSelect id={`${props.id}-print-lang`} names={PAGE_LANGUAGES} value={props.printing.picked()} label={t("printLanguage")} onPick={props.printing.pick} />
    </span>
  );
}

/**
 * @description
 * The prayer times of several days, one a row.
 *
 * @param props Its properties.
 * @param props.days The days.
 * @param props.lang The language it is in.
 * @param props.heads What its first two columns are about.
 * @param props.cells What they say of a day, the first one being what the row is about.
 * @param props.notes What is said of some of the times, under their name.
 * @param props.isToday Whether a day is the current one.
 * @returns The table.
 */
export function TimesTable(props: {
  days: TPrayerTimes[];
  lang: TPageLanguage;
  heads: [string, string];
  cells: [(day: TPrayerTimes) => JSX.Element, (day: TPrayerTimes) => JSX.Element];
  notes?: Partial<Record<typeof DAY_TIMES[number], string>>;
  isToday: (day: TPrayerTimes) => boolean;
}) {
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">{props.heads[0]}</th>
          <th scope="col">{props.heads[1]}</th>
          <For each={DAY_TIMES}>
            {id => (
              <th scope="col" class={{ noted: props.notes?.[id] !== undefined }}>
                {nameOf(PRAYER_NAMES[id], props.lang)}
                <Show when={props.notes?.[id]}>{note => <small>{note()}</small>}</Show>
              </th>
            )}
          </For>
        </tr>
      </thead>
      <tbody>
        <For each={props.days} keyed={day => day.date.gregorian.date}>
          {(day, index) => (
            <tr style={{ "--i": index() }} class={{ today: props.isToday(day()), friday: day().date.gregorian.day.weekDay === FRIDAY }}>
              <th scope="row" aria-current={props.isToday(day()) ? "date" : undefined}>{props.cells[0](day())}</th>
              <td>{props.cells[1](day())}</td>
              <For each={getDayTimes(day())} keyed={time => time.id}>
                {time => <td class={{ minor: time().id === "sunrise", noted: props.notes?.[time().id] !== undefined }}>{time().time}</td>}
              </For>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  );
}

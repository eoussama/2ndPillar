import type { TNullable } from "@eoussama/core";
import type { TQuery } from "../state/query";
import type { TRamadan } from "../state/ramadan";
import type { TTodayQuery } from "../state/today";
import { SECONDS_PER_DAY } from "@2ndpillar/core";
import { Show } from "solid-js";
import { formatShortDate, getDirection, translate } from "../i18n";
import { distance, fullDateOf, nameOf, t } from "../text";
import { createPrinting, PrintButton, TimesTable } from "./times-table";
import { Section } from "./ui";



/**
 * @description
 * When Ramadan starts, then the times of each of its days, which can be printed. There is nothing
 * for the rest of the year.
 *
 * @param props Its properties.
 * @param props.ramadan Ramadan.
 * @param props.today The prayer times of the day.
 * @returns The part of the page.
 */
export function Ramadan(props: { ramadan: TQuery<TNullable<TRamadan>>; today: TTodayQuery }) {
  const printing = createPrinting();
  const text = (...[key, values]: Parameters<typeof t>) => translate(printing.lang(), key, values);

  return (
    <Show when={props.ramadan.data()}>
      {(ramadan) => {
        const year = () => ramadan().start.hijri.year;
        const last = () => ramadan().days.at(-1);

        const summary = () => {
          const { start, daysLeft } = ramadan();

          return daysLeft > 0
            ? t("ramadanStarts", { year: year(), date: fullDateOf(start.gregorian), left: distance(daysLeft) })
            : t("ramadanDay", { year: year(), day: 1 - daysLeft });
        };

        const isPartial = () => last()!.date.timestamp + SECONDS_PER_DAY < ramadan().end.timestamp;

        return (
          <Section id="ramadan" title={t("ramadan")} isPrinting={printing.isPrinting()}>
            <div class="month-head">
              <p class="lead">
                <span class="summary">{summary()}</span>
                <Show when={ramadan().daysLeft > 0 && ramadan().start.estimated}>
                  {" "}
                  <small>{t("estimated")}</small>
                </Show>
              </p>
              <Show when={last()}><PrintButton id="ramadan" printing={printing} /></Show>
            </div>

            <Show when={last()} fallback={<p class="note">{t("ramadanSoon")}</p>}>
              <div lang={printing.lang()} dir={getDirection(printing.lang())}>
                <p class="print-only lead">
                  <strong id="ramadan-name">{`${text("ramadan")} ${year()}`}</strong>
                  {" "}
                  <span>{nameOf(props.today.data()?.day.city.names ?? { ar: "", en: "", es: "", fr: "" }, printing.lang())}</span>
                </p>
                <div id="ramadan-table" class="scroll" tabindex="0" role="region" aria-labelledby="ramadan-name">
                  <TimesTable
                    days={ramadan().days}
                    lang={printing.lang()}
                    heads={[text("day"), text("date")]}
                    cells={[
                      ({ date }) => date.hijri.day.monthDay,
                      ({ date }) => (
                        <>
                          <span class="week-day">{nameOf(date.gregorian.day.name, printing.lang())}</span>
                          {` ${formatShortDate(printing.lang(), date.timestamp)}`}
                        </>
                      ),
                    ]}
                    notes={{ fajr: text("suhoor"), maghrib: text("iftar") }}
                    isToday={({ date }) => date.timestamp === props.today.data()?.day.date.timestamp}
                  />
                </div>
                <p class="print-only note">{text("credits")}</p>
              </div>
              <Show when={isPartial()}>
                <p class="note">{t("ramadanPartial", { date: fullDateOf(last()!.date.gregorian) })}</p>
              </Show>
            </Show>
          </Section>
        );
      }}
    </Show>
  );
}

import type { TNullable } from "@eoussama/core";
import type { TToday } from "../state/deadlines";
import type { TQuery } from "../state/query";
import type { TRamadan } from "../state/ramadan";
import type { TTodayQuery } from "../state/today";
import { Show } from "solid-js";
import { toLink } from "../link";
import { preferences } from "../preferences";
import { now } from "../state/clock";
import { getFast } from "../state/ramadan";
import { dateOf, duration, lang, nameOf, t } from "../text";
import { CityPicker } from "./city-picker";
import { Day } from "./day";
import { CopyButton, Loaded } from "./ui";



/**
 * @description
 * The next prayer and the times of the day.
 *
 * @param props Its properties.
 * @param props.today The prayer times of the day.
 * @param props.ramadan Ramadan.
 * @returns The first part of the page.
 */
export function Hero(props: { today: TTodayQuery; ramadan: TQuery<TNullable<TRamadan>> }) {
  // What the fast is waiting for, during Ramadan.
  const fast = (today: TToday) => {
    const ramadan = props.ramadan.data();

    return ramadan && getFast(ramadan, today, now());
  };

  return (
    <section id="today" class="hero">
      <div class="title">
        <CityPicker name={props.today.data()?.day.city.names} />
        <Show when={props.today.data()?.day.city.names}>
          {names => <CopyButton id="share" link={toLink({ city: preferences().city, lang: lang() })} share={t("titleIn", { city: nameOf(names()) })} />}
        </Show>
      </div>

      <Loaded query={props.today}>
        {today => (
          <>
            <Show when={today().next}>
              {next => (
                <p class="headline" role="timer">
                  <strong>{nameOf(next().name)}</strong>
                  {" "}
                  <Show when={duration((today().deadlines.prayer! - now()) / 1_000)} keyed>{time => <span>{t("timeLeft", { time })}</span>}</Show>
                </p>
              )}
            </Show>

            <p class="date">
              <Show when={today().next && today().next?.date.timestamp !== today().day.date.timestamp}>
                <span>
                  {t("tomorrow")}
                  {" "}
                  {today().next?.time}
                </span>
              </Show>
              <span>{`${nameOf(today().day.date.gregorian.day.name)} ${dateOf(today().day.date.gregorian)}`}</span>
              <span>{dateOf(today().day.date.hijri)}</span>
              <Show when={today().day.date.estimated}><small>{t("estimated")}</small></Show>
              <Show when={today().isKept}><small id="kept">{t("kept")}</small></Show>
            </p>

            <Show when={fast(today())}>
              {fast => (
                <p id="fast" class="fast">
                  <i class="icon crescent" aria-hidden="true" />
                  <span>{t(`${fast().kind}In`, { time: duration(fast().left) })}</span>
                  {" "}
                  <time>{fast().time}</time>
                </p>
              )}
            </Show>

            <Day today={today()} />
          </>
        )}
      </Loaded>
    </section>
  );
}

import type { TNextPrayer } from "@2ndpillar/core";
import type { TDeadlines } from "../state/deadlines";
import type { TTodayQuery } from "../state/today";
import { Show } from "solid-js";
import { now } from "../state/clock";
import { dateOf, duration, nameOf, t } from "../text";
import { CityPicker } from "./city-picker";
import { Day } from "./day";
import { Loaded } from "./ui";



/**
 * @description
 * The next prayer and the times of the day.
 *
 * @param props Its properties.
 * @param props.today The prayer times of the day.
 * @returns The first part of the page.
 */
export function Hero(props: { today: TTodayQuery }) {
  const left = ({ next, deadlines }: { next: TNextPrayer; deadlines: TDeadlines }) =>
    duration(next.timestamp - (now() + deadlines.drift) / 1_000);

  return (
    <section id="today" class="hero">
      <CityPicker name={props.today.data()?.day.city.names} />

      <Loaded query={props.today}>
        {today => (
          <>
            <Show when={today().next}>
              {next => (
                <p class="headline" role="timer">
                  <strong>{nameOf(next().name)}</strong>
                  {" "}
                  <Show when={left({ ...today(), next: next() })} keyed>{time => <span>{t("timeLeft", { time })}</span>}</Show>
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
            </p>

            <Day today={today()} />
          </>
        )}
      </Loaded>
    </section>
  );
}

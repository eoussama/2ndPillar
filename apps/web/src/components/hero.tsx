import type { TTodayQuery } from "../state/today";
import { Show } from "solid-js";
import { now } from "../state/clock";
import { dateOf, duration, nameOf, t } from "../text";
import { CityPicker } from "./city-picker";
import { Day } from "./day";
import { Failure } from "./ui";



/**
 * @description
 * The next prayer and the times of the day.
 *
 * @param props Its properties.
 * @param props.today The prayer times of the day.
 * @returns The first part of the page.
 */
export function Hero(props: { today: TTodayQuery }) {
  const left = () => {
    const prayer = props.today.data()?.deadlines.prayer;

    return prayer ? duration((prayer - now()) / 1_000) : "";
  };

  return (
    <section id="today" class="hero">
      <CityPicker name={props.today.data()?.day.city.names} />

      <Show when={props.today.failed()}><Failure retry={props.today.retry} /></Show>

      <Show when={props.today.data()}>
        {today => (
          <>
            <Show when={today().next}>
              {next => (
                <p class="headline" role="timer">
                  <strong>{nameOf(next().name)}</strong>
                  {" "}
                  <Show when={left()} keyed>{time => <span>{t("timeLeft", { time })}</span>}</Show>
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
      </Show>
    </section>
  );
}

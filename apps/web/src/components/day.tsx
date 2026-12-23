import type { TNullable } from "@eoussama/core";
import type { TToday } from "../state/deadlines";
import { getDayTimes, parseTimezone } from "@2ndpillar/core";
import { For, Show } from "solid-js";
import { getHeight, toHours } from "../sky";
import { now } from "../state/clock";
import { nameOf } from "../text";
import { Star } from "./ui";



const WIDTH = 1_000;
const HEIGHT = 330;
const HORIZON = 212;
const PEAK = 62;

/**
 * @description
 * How long it takes to go around the clock, in milliseconds.
 */
const DAY = 86_400_000;

/**
 * @description
 * The day as the path the sun follows, with each prayer where it falls on it. It turns into a
 * list on a narrow screen, under the path.
 *
 * @param props Its properties.
 * @param props.today The prayer times of the day.
 * @returns The day.
 */
export function Day(props: { today: TToday }) {
  const times = () => getDayTimes(props.today.day);
  const sunrise = () => toHours(props.today.day.sunrise);
  const sunset = () => toHours(props.today.day.prayers.maghrib);

  const x = (hour: number) => hour / 24 * WIDTH;
  const y = (hour: number) => HORIZON - getHeight(hour, sunrise(), sunset()) * (HORIZON - PEAK);

  // The clock of the device may be off, which the next prayer makes up for.
  const hour = () => {
    const { next, deadlines, day } = props.today;
    const offset = (parseTimezone(day.timezone) ?? 0) * 60_000;
    const time = next && deadlines.prayer !== null ? next.timestamp * 1_000 - (deadlines.prayer - now()) : now();

    return ((time + offset) % DAY + DAY) % DAY / 3_600_000;
  };

  const path = (from: number, to: number) => {
    const steps = Math.max(2, Math.ceil((to - from) * 8));

    return Array.from({ length: steps + 1 }, (_, step) => {
      const at = from + (to - from) * step / steps;

      return `${step ? "L" : "M"}${x(at).toFixed(1)} ${y(at).toFixed(1)}`;
    }).join("");
  };

  const isUp = () => hour() >= sunrise() && hour() <= sunset();

  const nextId = (): TNullable<string> => {
    const { next, day } = props.today;

    return next && next.date.timestamp === day.date.timestamp ? next.prayer : null;
  };

  return (
    <div class="day">
      <svg class="sky" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
        <path class="light" d={`${path(sunrise(), sunset())}Z`} />
        <path class="horizon" d={`M0 ${HORIZON}H${WIDTH}`} />
        <path class="ahead" d={path(0, 24)} />
        <path class="passed" d={path(0, hour())} />
        <circle class={["sun", { up: isUp() }]} cx={x(hour())} cy={y(hour())} r="11" />
      </svg>

      <ol class="times">
        <For each={times()} keyed={time => time.id}>
          {time => (
            <li
              class={[time().id, { next: time().id === nextId(), passed: toHours(time().time) < hour() }]}
              style={{ "--x": `${toHours(time().time) / 24 * 100}%`, "--y": `${y(toHours(time().time)) / HEIGHT * 100}%` }}
            >
              <Show when={time().id === nextId()} fallback={<i class="dot" />}><Star /></Show>
              <span>{nameOf(time().name)}</span>
              {" "}
              <time>{time().time}</time>
            </li>
          )}
        </For>
      </ol>
    </div>
  );
}

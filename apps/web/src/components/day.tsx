import type { TNullable } from "@eoussama/core";
import type { TToday } from "../state/deadlines";
import { getDayTimes, parseTimezone } from "@2ndpillar/core";
import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { getDirection } from "../i18n";
import { isStill } from "../motion";
import { findSpot, getHeight, toHours } from "../sky";
import { now } from "../state/clock";
import { lang, nameOf, t } from "../text";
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
 * How long the sun takes to get where it is once the page opens, in milliseconds.
 */
const INTRO = 2_000;

/**
 * @description
 * Where the stars are and how big, on both sides of the day.
 */
const STARS = [[28, 116, 5], [66, 38, 7], [118, 92, 4], [164, 22, 5], [214, 74, 6], [842, 18, 5], [882, 60, 4], [918, 108, 6], [952, 28, 7], [980, 126, 4]] as const;

/**
 * @description
 * The day as the path the sun follows, with each prayer where it falls on it and where the time
 * is right now. The prayers turn into a list on a narrow screen, under the path.
 *
 * @param props Its properties.
 * @param props.today The prayer times of the day.
 * @returns The day.
 */
export function Day(props: { today: TToday }) {
  // How much of the way the sun went since the page was opened, from 0 to 1.
  const [intro, setIntro] = createSignal(isStill() ? 1 : 0);

  const [resized, setResized] = createSignal(0);

  let day!: HTMLDivElement;
  let label!: HTMLParagraphElement;

  const times = () => getDayTimes(props.today.day);

  const hours = createMemo(() => {
    const { sunrise, prayers } = props.today.day;

    return { sunrise: toHours(sunrise), sunset: toHours(prayers.maghrib) };
  });

  const x = (hour: number) => hour / 24 * WIDTH;
  const y = (hour: number) => HORIZON - getHeight(hour, hours().sunrise, hours().sunset) * (HORIZON - PEAK);

  // The time in the city, in milliseconds since midnight. The clock of the device may be off,
  // which the next prayer makes up for.
  const time = () => {
    const { next, deadlines, day } = props.today;
    const offset = (parseTimezone(day.timezone) ?? 0) * 60_000;
    const current = next && deadlines.prayer !== null ? next.timestamp * 1_000 - (deadlines.prayer - now()) : now();

    return ((current + offset) % DAY + DAY) % DAY;
  };

  const clock = () => new Date(time()).toISOString().slice(11, 19);
  const hour = () => time() / 3_600_000 * intro();
  const isDay = (at: number) => at >= hours().sunrise && at <= hours().sunset;
  const isUp = () => isDay(hour());

  // Where the time is written only changes with the minutes.
  const minute = createMemo(() => Math.floor(time() / 60_000));

  const path = (from: number, to: number) => {
    const steps = Math.max(2, Math.ceil((to - from) * 8));

    return Array.from({ length: steps + 1 }, (_, step) => {
      const at = from + (to - from) * step / steps;

      return `${step ? "L" : "M"}${x(at).toFixed(1)} ${y(at).toFixed(1)}`;
    }).join("");
  };

  // What is under the path, down to the horizon.
  const light = (to: number) => `${path(hours().sunrise, Math.min(Math.max(to, hours().sunrise), hours().sunset))}V${HORIZON}Z`;

  // Neither changes during the day, unlike what is drawn over them.
  const wholePath = createMemo(() => path(0, 24));
  const wholeLight = createMemo(() => light(24));

  const nextId = (): TNullable<string> => {
    const { next, day } = props.today;

    return next && next.date.timestamp === day.date.timestamp ? next.prayer : null;
  };

  // Writes the time where it covers nothing.
  createEffect(() => {
    const point = (at: number) => ({ x: x(at) / WIDTH, y: y(at) / WIDTH });
    const at = minute() / 60;

    // What the room the prayers take depends on, as it is measured on the page.
    resized();
    times();
    nextId();

    return {
      isUp: isDay(at),
      isReversed: getDirection(lang()) === "rtl",
      sun: point(at),
      path: Array.from({ length: 24 * 4 + 1 }, (_, quarter) => point(quarter / 4)),
    };
  }, ({ isUp, isReversed, sun, path }) => {
    const { left, top, width } = day.getBoundingClientRect();
    const place = ({ x, y }: typeof sun) => ({ left: (isReversed ? 1 - x : x) * width, top: y * width });

    const names = [...day.querySelectorAll(".times li > *")].map((element) => {
      const box = element.getBoundingClientRect();

      return { left: box.left - left, top: box.top - top, width: box.width, height: box.height };
    });

    const line = path.slice(1).map((point, index) => {
      const [from, to] = [place(path[index]), place(point)];

      return {
        left: Math.min(from.left, to.left),
        top: Math.min(from.top, to.top),
        width: Math.abs(to.left - from.left),
        height: Math.abs(to.top - from.top),
      };
    });

    const spot = findSpot({ ...place(sun), width: label.offsetWidth, height: label.offsetHeight }, [...names, ...line], width, isUp);

    label.style.translate = `${Math.round(spot.x)}px ${Math.round(spot.y)}px`;
  });

  // Once it is on the page, then with the fonts or in another language.
  onSettled(() => {
    const observer = new ResizeObserver(() => setResized(count => count + 1));

    observer.observe(day);
    observer.observe(label);

    return () => observer.disconnect();
  });

  onSettled(() => {
    let frame = 0;
    let start: number | undefined;

    const move = (at: number) => {
      start ??= at;

      const progress = Math.min((at - start) / INTRO, 1);

      setIntro(progress < 0.5 ? 4 * progress ** 3 : 1 - (2 - 2 * progress) ** 3 / 2);

      if (progress < 1) {
        frame = requestAnimationFrame(move);
      }
    };

    if (!isStill()) {
      frame = requestAnimationFrame(move);
    }

    return () => cancelAnimationFrame(frame);
  });

  return (
    <div ref={day} class={["day", { up: isUp() }]}>
      <svg class="sky" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
        <g class="stars">
          <For each={STARS}>
            {([left, top, size], index) => (
              <path style={{ "--i": index() }} transform={`translate(${left} ${top}) scale(${size})`} d="M0 -1L.2 -.2L1 0L.2 .2L0 1L-.2 .2L-1 0L-.2 -.2Z" />
            )}
          </For>
        </g>
        <path class="light" d={wholeLight()} />
        <path class="light lit" d={light(hour())} />
        <path class="horizon" d={`M0 ${HORIZON}H${WIDTH}`} />
        <path class="ahead" d={wholePath()} />
        <path class="gone" d={path(0, hour())} />
      </svg>

      <ol class="times">
        <For each={times()} keyed={entry => entry.id}>
          {entry => (
            <li
              class={[entry().id, { next: entry().id === nextId(), passed: toHours(entry().time) < hour() }]}
              style={{ "--at": toHours(entry().time) / 24, "--y": y(toHours(entry().time)) / WIDTH }}
            >
              <Show when={entry().id === nextId()} fallback={<i class="dot" />}><Star /></Show>
              <span>{nameOf(entry().name)}</span>
              {" "}
              <time>{entry().time}</time>
            </li>
          )}
        </For>
      </ol>

      <div
        id="now"
        class={["now", { settled: intro() === 1 }]}
        style={{ "--at": hour() / 24, "--y": y(hour()) / WIDTH }}
      >
        <svg class="orb" viewBox="-24 -24 48 48" aria-hidden="true">
          <Show when={isUp()} fallback={<path class="moon" d="M5.5 -10.5A11.5 11.5 0 1 0 5.5 10.5A9 9 0 1 1 5.5 -10.5Z" />}>
            <path class="rays" d="M0 -21V-15M0 21V15M-21 0H-15M21 0H15M-14.8 -14.8L-10.6 -10.6M14.8 14.8L10.6 10.6M-14.8 14.8L-10.6 10.6M14.8 -14.8L10.6 -10.6" />
            <circle class="sun" r="10" />
          </Show>
        </svg>
        <p ref={label} class="now-time">
          <span>{t("now")}</span>
          {" "}
          <time dir="ltr">
            {clock().slice(0, 5)}
            <small>{clock().slice(5)}</small>
          </time>
        </p>
      </div>
    </div>
  );
}

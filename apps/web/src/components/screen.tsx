import type { TToday } from "../state/deadlines";
import { getDayTimes } from "@2ndpillar/core";
import { For, Show } from "solid-js";
import { ROOT_URL } from "../config";
import { preferences } from "../preferences";
import { toHours } from "../sky";
import { createStock } from "../state/ahead";
import { now } from "../state/clock";
import { getCityTime } from "../state/deadlines";
import { createPage } from "../state/page";
import { createFullScreen, createPresence, keepAwake } from "../state/screen";
import { createToday } from "../state/today";
import { dateOf, duration, nameOf, t } from "../text";
import { Loaded, Star } from "./ui";



/**
 * @description
 * How long a prayer is announced for once its time has come, in minutes.
 */
const CALL = 10;

/**
 * @description
 * The time, the prayers of the day and the next one, as big as the screen allows.
 *
 * @param props Its properties.
 * @param props.today The prayer times of the day.
 * @returns What is on the screen.
 */
function Board(props: { today: TToday }) {
  const time = () => getCityTime(props.today, now());
  const clock = () => new Date(time()).toISOString().slice(11, 19);
  const times = () => getDayTimes(props.today.day);

  // How many minutes ago the time of a prayer was, negative when it is still to come.
  const since = (at: string) => Math.floor(time() / 60_000) - Math.round(toHours(at) * 60);

  const called = () => times().find(({ id, time }) => id !== "sunrise" && since(time) >= 0 && since(time) < CALL);

  // The first one of the following day is not on the screen yet.
  const next = () => {
    const { next, day } = props.today;

    return next && { ...next, isTomorrow: next.date.timestamp !== day.date.timestamp };
  };

  return (
    <>
      <div class="top">
        <h1>{t("titleIn", { city: nameOf(props.today.day.city.names) })}</h1>
        <p class="date">
          <span>{`${nameOf(props.today.day.date.gregorian.day.name)} ${dateOf(props.today.day.date.gregorian)}`}</span>
          <span>{dateOf(props.today.day.date.hijri)}</span>
        </p>
      </div>

      <div class="middle">
        <time class="clock" dir="ltr">
          {clock().slice(0, 5)}
          <small>{clock().slice(5)}</small>
        </time>
        <p class={["headline", { called: called() !== undefined }]} role="timer">
          <Show
            when={called()}
            fallback={(
              <Show when={next()}>
                {next => (
                  <>
                    <strong>{nameOf(next().name)}</strong>
                    {" "}
                    <span>{t("timeLeft", { time: duration((props.today.deadlines.prayer! - now()) / 1_000) })}</span>
                    <Show when={next().isTomorrow}>
                      {" "}
                      <small>{`${t("tomorrow")} ${next().time}`}</small>
                    </Show>
                  </>
                )}
              </Show>
            )}
          >
            {prayer => <strong>{t("prayerTime", { prayer: nameOf(prayer().name) })}</strong>}
          </Show>
        </p>
      </div>

      <ol class="prayers">
        <For each={times()} keyed={entry => entry.id}>
          {entry => (
            <li class={[entry().id, { next: !called() && !next()?.isTomorrow && entry().id === next()?.prayer, called: entry().id === called()?.id, passed: since(entry().time) >= CALL }]}>
              <span>
                <Star />
                {nameOf(entry().name)}
              </span>
              {" "}
              <time>{entry().time}</time>
            </li>
          )}
        </For>
      </ol>

      <Show when={props.today.isKept}><p id="kept">{t("kept")}</p></Show>
    </>
  );
}

/**
 * @description
 * What the screen of a mosque shows, from the other end of the room. What there is to do with it
 * goes away on its own.
 *
 * @returns The page.
 */
export function Screen() {
  const today = createToday(() => preferences().city);
  const isThere = createPresence();
  const { isFull, toggle } = createFullScreen();

  createStock(() => preferences().city, today);
  keepAwake();

  createPage(today, () => {
    const city = today.data()?.day.city;

    return city && `${t("titleIn", { city: nameOf(city.names) })} · ${t("name")}`;
  });

  return (
    <main class={["screen", { idle: !isThere() }]}>
      <Loaded query={today}>
        {today => <Board today={today()} />}
      </Loaded>
      <nav class="controls">
        <Show when={toggle}>
          {toggle => <button id="full" type="button" class="pill" onClick={() => toggle()()}>{isFull() ? t("leaveFullScreen") : t("fullScreen")}</button>}
        </Show>
        <a class="pill" href={ROOT_URL}>{t("backToSite")}</a>
      </nav>
    </main>
  );
}

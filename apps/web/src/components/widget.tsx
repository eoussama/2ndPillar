import type { TToday } from "../state/deadlines";
import { getDayTimes } from "@2ndpillar/core";
import { For, Show } from "solid-js";
import { toLink } from "../link";
import { preferences } from "../preferences";
import { now } from "../state/clock";
import { getMinutesSince, getNextId } from "../state/deadlines";
import { createPage } from "../state/page";
import { createToday } from "../state/today";
import { dateOf, duration, lang, nameOf, t } from "../text";
import { Loaded, Star } from "./ui";



/**
 * @description
 * The prayers of the day and the next one in little room, such as the one of another website.
 *
 * @param props Its properties.
 * @param props.today The prayer times of the day.
 * @returns The block.
 */
export function Block(props: { today: TToday }) {
  const city = () => props.today.day.city;

  return (
    <div class="block">
      <div class="about">
        <p class="place">{nameOf(city().names)}</p>
        <p class="note">{dateOf(props.today.day.date.hijri)}</p>
        <Show when={props.today.next}>
          {next => (
            <p class="coming" role="timer">
              <strong>{nameOf(next().name)}</strong>
              {" "}
              <span>{t("timeLeft", { time: duration((props.today.deadlines.prayer! - now()) / 1_000) })}</span>
            </p>
          )}
        </Show>
      </div>

      <ol>
        <For each={getDayTimes(props.today.day)} keyed={entry => entry.id}>
          {entry => (
            <li class={{ next: entry().id === getNextId(props.today), passed: getMinutesSince(props.today, now(), entry().time) >= 0 }}>
              <span>{nameOf(entry().name)}</span>
              {" "}
              <time>{entry().time}</time>
            </li>
          )}
        </For>
      </ol>

      <p class="credit">
        <Star />
        <a href={toLink(city(), lang())} target="_blank" rel="noopener">{t("name")}</a>
      </p>
    </div>
  );
}

/**
 * @description
 * What other websites embed, which only goes by its address.
 *
 * @returns The page.
 */
export function Widget() {
  const today = createToday(() => preferences().city);

  const title = () => {
    const city = today.data()?.day.city;

    return city && `${t("titleIn", { city: nameOf(city.names) })} · ${t("name")}`;
  };

  createPage(today, title);

  return (
    <main class="widget">
      <h1 class="unseen">{title() ?? t("pageTitle")}</h1>
      <Loaded query={today}>
        {today => <Block today={today()} />}
      </Loaded>
    </main>
  );
}

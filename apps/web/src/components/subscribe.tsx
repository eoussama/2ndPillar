import type { TTimings } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import type { TChoice } from "../feeds";
import { PRAYER_NAMES, PRAYERS } from "@2ndpillar/core";
import { createSignal, For, Show, untrack } from "solid-js";
import { API_URL } from "../config";
import { getChoice, getEventsFeed, getFastingFeed, getTimingsFeed, toGoogle, toWebcal } from "../feeds";
import { API_LANGUAGES, toApiLanguage } from "../i18n";
import { preferences, setPreferences } from "../preferences";
import { comma, lang, nameOf, quantity, t } from "../text";
import { CopyButton, LanguageSelect, Section } from "./ui";



/**
 * @description
 * The reminders to choose from, in minutes before the prayer.
 */
const REMINDERS: ReadonlyArray<TNullable<number>> = [null, 0, 5, 10, 15, 30];

/**
 * @description
 * A list of reminders to choose from.
 *
 * @param props Its properties.
 * @param props.id Its identifier.
 * @param props.value The chosen one.
 * @param props.canLeaveOut Whether the calendar can do without what it is about, undefined when there is no such thing.
 * @param props.onPick What to do once one is picked.
 * @returns The list.
 */
function ReminderSelect<T extends TChoice>(props: { id: string; value: T; canLeaveOut?: boolean; onPick: (choice: T) => void }) {
  const name = (minutes: TNullable<number>) => {
    if (minutes === null) {
      return t("reminderNone");
    }

    return minutes ? t("reminderBefore", { time: quantity(minutes, "minute") }) : t("reminderAtTime");
  };

  return (
    <select id={props.id} value={String(props.value)} onChange={({ currentTarget }) => props.onPick(JSON.parse(currentTarget.value))}>
      <For each={REMINDERS}>
        {minutes => <option value={String(minutes)}>{name(minutes)}</option>}
      </For>
      <Show when={props.canLeaveOut !== undefined}>
        <option value="false" disabled={!props.canLeaveOut}>{t("reminderLeftOut")}</option>
      </Show>
    </select>
  );
}

/**
 * @description
 * What there is to do with a calendar that has no options.
 *
 * @param props Its properties.
 * @param props.id What the identifiers of its links start with.
 * @param props.text What it is about.
 * @param props.feed Its address.
 * @returns The links.
 */
function FeedLinks(props: { id: string; text: string; feed: string }) {
  return (
    <p class="links">
      {props.text}
      {" "}
      <a id={`${props.id}-apple`} href={toWebcal(props.feed)}>{t("apple")}</a>
      {comma()}
      <a id={`${props.id}-google`} href={toGoogle(props.feed)} target="_blank" rel="noopener noreferrer">{t("google")}</a>
      {comma()}
      <CopyButton id={`${props.id}-copy`} link={props.feed} />
    </p>
  );
}

/**
 * @description
 * The calendars to subscribe to.
 *
 * @returns The part of the page.
 */
export function Subscribe() {
  // The one of the page, until another one is picked for it.
  const [feedLang, setFeedLang] = createSignal(() => toApiLanguage(lang()));

  const timings = () => getTimingsFeed(API_URL, { ...preferences(), lang: feedLang() });

  // It is then up to the visitor to open it or not.
  const hasChoices = untrack(() => Object.keys(preferences().prayers).length > 0);

  const choice = (prayer: keyof TTimings) => getChoice(preferences(), prayer);

  // The prayers that were left out stay so, the others go by it.
  const remind = (alarm: TNullable<number>) => {
    setPreferences({ alarm, prayers: Object.fromEntries(PRAYERS.filter(id => choice(id) === false).map(id => [id, false])) });
  };

  return (
    <Section id="subscribe" title={t("subscribe")}>
      <p class="lead">{t("subscribeText")}</p>

      <div class="options">
        <label>
          <span>{t("feedLanguage")}</span>
          <LanguageSelect id="feed-lang" names={API_LANGUAGES} value={feedLang()} onPick={setFeedLang} />
        </label>
        <label>
          <span>{t("reminder")}</span>
          <ReminderSelect id="feed-alarm" value={preferences().alarm} onPick={remind} />
        </label>
        <label class="check">
          <input id="feed-sunrise" type="checkbox" checked={preferences().sunrise} onChange={({ currentTarget }) => setPreferences({ sunrise: currentTarget.checked })} />
          <span>{t("includeSunrise")}</span>
        </label>
      </div>

      <details id="feed-prayers" open={hasChoices}>
        <summary>
          <span class="link">{t("choosePrayers")}</span>
          <i class="icon" aria-hidden="true" />
        </summary>
        <div class="options">
          <For each={PRAYERS}>
            {id => (
              <label>
                <span>{nameOf(PRAYER_NAMES[id])}</span>
                <ReminderSelect
                  id={`feed-${id}`}
                  value={choice(id)}
                  canLeaveOut={PRAYERS.some(other => other !== id && choice(other) !== false)}
                  onPick={own => setPreferences({ prayers: { ...preferences().prayers, [id]: own } })}
                />
              </label>
            )}
          </For>
        </div>
      </details>

      <div class="actions">
        <a id="feed-apple" class="button" href={toWebcal(timings())}>{t("addApple")}</a>
        <a id="feed-google" class="button" href={toGoogle(timings())} target="_blank" rel="noopener noreferrer">{t("addGoogle")}</a>
        <CopyButton id="feed-copy" link={timings()} />
      </div>

      <FeedLinks id="events" text={t("addEvents")} feed={getEventsFeed(API_URL, feedLang())} />
      <FeedLinks id="fasting" text={t("addFasting")} feed={getFastingFeed(API_URL, feedLang())} />

      <p class="note">{t("googleNote")}</p>
    </Section>
  );
}

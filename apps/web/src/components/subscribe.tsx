import type { TNullable } from "@eoussama/core";
import { createSignal, For, Show } from "solid-js";
import { API_URL } from "../config";
import { getEventsFeed, getTimingsFeed, toGoogle, toWebcal } from "../feeds";
import { API_LANGUAGES, toApiLanguage } from "../i18n";
import { preferences, setPreferences } from "../preferences";
import { comma, lang, quantity, t } from "../text";
import { LanguageSelect, Section } from "./ui";



/**
 * @description
 * The reminders to choose from, in minutes before the prayer.
 */
const REMINDERS: ReadonlyArray<TNullable<number>> = [null, 0, 5, 10, 15, 30];

/**
 * @description
 * The calendars to subscribe to.
 *
 * @returns The part of the page.
 */
export function Subscribe() {
  // The one of the page, until another one is picked for it.
  const [picked, setPicked] = createSignal<{ page: string; feed: ReturnType<typeof toApiLanguage> }>();
  const [copied, setCopied] = createSignal<{ feed: string; failed: boolean }>();

  const feedLang = () => {
    const choice = picked();

    return choice?.page === lang() ? choice.feed : toApiLanguage(lang());
  };

  const timings = () => getTimingsFeed(API_URL, { ...preferences(), lang: feedLang() });
  const events = () => getEventsFeed(API_URL, feedLang());

  const nameReminder = (minutes: TNullable<number>) => {
    if (minutes === null) {
      return t("reminderNone");
    }

    return minutes ? t("reminderBefore", { time: quantity(minutes, "minute") }) : t("reminderAtTime");
  };

  const copy = async (feed: string) => {
    try {
      await navigator.clipboard.writeText(feed);
      setCopied({ feed, failed: false });
    }
    catch {
      setCopied({ feed, failed: true });
    }
  };

  // What was copied is not worth mentioning anymore once other options are picked.
  const status = () => {
    const last = copied();

    return last && [timings(), events()].includes(last.feed) ? last : undefined;
  };

  return (
    <Section id="subscribe" title={t("subscribe")}>
      <p class="lead">{t("subscribeText")}</p>

      <div class="options">
        <label>
          <span>{t("feedLanguage")}</span>
          <LanguageSelect id="feed-lang" names={API_LANGUAGES} value={feedLang()} onPick={feed => setPicked({ page: lang(), feed })} />
        </label>
        <label>
          <span>{t("reminder")}</span>
          <select id="feed-alarm" value={preferences().alarm ?? ""} onChange={({ currentTarget }) => setPreferences({ alarm: currentTarget.value === "" ? null : Number(currentTarget.value) })}>
            <For each={REMINDERS}>
              {minutes => <option value={minutes ?? ""}>{nameReminder(minutes)}</option>}
            </For>
          </select>
        </label>
        <label class="check">
          <input id="feed-sunrise" type="checkbox" checked={preferences().sunrise} onChange={({ currentTarget }) => setPreferences({ sunrise: currentTarget.checked })} />
          <span>{t("includeSunrise")}</span>
        </label>
      </div>

      <div class="actions">
        <a id="feed-apple" class="button" href={toWebcal(timings())}>{t("addApple")}</a>
        <a id="feed-google" class="button" href={toGoogle(timings())} target="_blank" rel="noopener noreferrer">{t("addGoogle")}</a>
        <button id="feed-copy" type="button" class="link" onClick={() => void copy(timings())}>{t("copyLink")}</button>
      </div>

      <p class="links">
        {t("addEvents")}
        {" "}
        <a id="events-apple" href={toWebcal(events())}>{t("apple")}</a>
        {comma()}
        <a id="events-google" href={toGoogle(events())} target="_blank" rel="noopener noreferrer">{t("google")}</a>
        {comma()}
        <button id="events-copy" type="button" class="link" onClick={() => void copy(events())}>{t("copyLink")}</button>
      </p>

      <p id="feed-status" class="status" role="status">
        <Show when={status()}>
          {last => (
            <Show when={last().failed} fallback={t("copied")}>
              {t("copyFailed")}
              {" "}
              <code dir="ltr">{last().feed}</code>
            </Show>
          )}
        </Show>
      </p>

      <p class="note">{t("googleNote")}</p>
    </Section>
  );
}

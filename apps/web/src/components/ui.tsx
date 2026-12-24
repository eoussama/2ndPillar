import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";
import type { TQuery } from "../state/query";
import { tryCatch } from "@eoussama/core";
import { createSignal, For, Match, onSettled, Show, Switch } from "solid-js";
import { RequestError } from "../api";
import { reveal } from "../motion";
import { t } from "../text";



/**
 * @description
 * A part of the page, whose title is in the margin and which shows up once it is scrolled to.
 *
 * @param props Its properties.
 * @param props.id Its identifier.
 * @param props.title Its title.
 * @param props.isPrinting Whether it is being printed, without the other parts.
 * @param props.children Its content.
 * @returns The part.
 */
export function Section(props: { id: string; title: string; isPrinting?: boolean; children: JSX.Element }) {
  let section!: HTMLElement;

  onSettled(() => reveal(section));

  return (
    <section ref={section} id={props.id} class={["part", { printing: props.isPrinting }]} aria-labelledby={`${props.id}-title`}>
      <h2 id={`${props.id}-title`}>{props.title}</h2>
      <div class="content">{props.children}</div>
    </section>
  );
}

/**
 * @description
 * Tells that something could not be loaded, along with a way to try again.
 *
 * @param props Its properties.
 * @param props.retry What to do to try again.
 * @returns The message.
 */
export function Failure(props: { retry: () => void }) {
  return (
    <p class="failure" role="alert">
      {t("loadFailed")}
      {" "}
      <button type="button" class="link" onClick={() => props.retry()}>{t("retry")}</button>
    </p>
  );
}

/**
 * @description
 * Shows what was loaded, or why it could not be.
 *
 * @param props Its properties.
 * @param props.query What is loaded.
 * @param props.missing What to say when the API does not have it.
 * @param props.children Shows what was loaded.
 * @returns What to show.
 */
export function Loaded<T>(props: { query: TQuery<T>; missing?: string; children: (data: Accessor<NonNullable<T>>) => JSX.Element }) {
  const isMissing = () => {
    const error = props.query.error();

    return props.missing !== undefined && error instanceof RequestError && error.status === 404;
  };

  return (
    <Switch>
      <Match when={isMissing()}><p class="failure" role="alert">{props.missing}</p></Match>
      <Match when={props.query.error()}><Failure retry={props.query.retry} /></Match>
      <Match when={props.query.data()}>{data => props.children(data)}</Match>
    </Switch>
  );
}

/**
 * @description
 * A list of languages to choose from.
 *
 * @param props Its properties.
 * @param props.id Its identifier.
 * @param props.names The names of the languages.
 * @param props.value The chosen language.
 * @param props.label What it is for, when no label says it.
 * @param props.onPick What to do once one is picked.
 * @returns The list.
 */
export function LanguageSelect<T extends string>(props: { id: string; names: Readonly<Record<T, string>>; value: T; label?: string; onPick: (lang: T) => void }) {
  return (
    <select id={props.id} value={props.value} aria-label={props.label} title={props.label} onChange={({ currentTarget }) => props.onPick(currentTarget.value as T)}>
      <For each={Object.entries<string>(props.names)}>
        {([value, name]) => <option value={value} lang={value}>{name}</option>}
      </For>
    </select>
  );
}

/**
 * @description
 * A button that copies a link, and says so for a moment. The link shows up when the browser
 * refuses to copy it.
 *
 * @param props Its properties.
 * @param props.id Its identifier.
 * @param props.link The link.
 * @param props.label What it does, when what it copies is not a link.
 * @param props.share What the link is about, to send it to someone from the devices that can.
 * @returns The button, along with what became of it.
 */
export function CopyButton(props: { id: string; link: string; label?: string; share?: string }) {
  const [last, setLast] = createSignal<{ link: string; failed: boolean }>();
  let timer: ReturnType<typeof setTimeout>;

  // What was copied is not worth mentioning anymore once the link is another one.
  const status = () => last()?.link === props.link ? last() : undefined;
  const isCopied = () => status()?.failed === false;

  const copy = async (link: string, title?: string) => {
    if (title !== undefined && "share" in navigator) {
      const [error] = await tryCatch(async () => navigator.share({ title, url: link }));

      // Whoever changes their mind does not want it to be copied either.
      if (!error || error.name === "AbortError") {
        return;
      }
    }

    const [error] = await tryCatch(async () => navigator.clipboard.writeText(link));
    const failed = error !== null;

    clearTimeout(timer);
    setLast({ link, failed });

    if (!failed) {
      timer = setTimeout(setLast, 2_500, undefined);
    }
  };

  return (
    <>
      <button id={props.id} type="button" class={["link", "copy", { copied: isCopied(), share: props.share !== undefined }]} onClick={() => void copy(props.link, props.share)}>
        <i class="icon" aria-hidden="true" />
        <span>{props.share === undefined ? props.label ?? t("copyLink") : t("share")}</span>
        <span>{t("copied")}</span>
      </button>
      <span class={status()?.failed ? "status" : "unseen"} role="status">
        <Show when={status()}>
          <Show when={!isCopied()} fallback={t("copied")}>
            {t("copyFailed")}
            {" "}
            <code dir="ltr">{props.link}</code>
          </Show>
        </Show>
      </span>
    </>
  );
}

/**
 * @description
 * The eight-pointed star that marks what matters now, the one that ends the quarters of the Quran.
 *
 * @returns The star.
 */
export function Star() {
  return (
    <svg class="star" viewBox="-12 -12 24 24" aria-hidden="true">
      <path d="M0 -11.3L3.3 -8H8V-3.3L11.3 0L8 3.3V8H3.3L0 11.3L-3.3 8H-8V3.3L-11.3 0L-8 -3.3V-8H-3.3Z" />
    </svg>
  );
}

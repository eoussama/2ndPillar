import type { TTodayQuery } from "../state/today";
import type { TTheme } from "../theme";
import { createSignal, For, Show } from "solid-js";
import { toView } from "../link";
import { preferences } from "../preferences";
import { lang, nameOf, t } from "../text";
import { isTheme, THEME_NAMES, THEMES } from "../theme";
import { CopyButton, Section } from "./ui";
import { Block } from "./widget";



/**
 * @description
 * Where else the times can be shown: on the screen of a mosque, and on other websites.
 *
 * @param props Its properties.
 * @param props.today The prayer times of the day.
 * @returns The part of the page.
 */
export function Elsewhere(props: { today: TTodayQuery }) {
  const [theme, setTheme] = createSignal<TTheme>("auto");

  const link = () => ({ city: preferences().city, lang: lang() });
  const screen = () => toView("screen", link());

  // The code ends up on another website, whatever the ministry calls its cities.
  const code = (city: string) => {
    const [src, title] = [toView("widget", { ...link(), theme: theme() }), t("titleIn", { city })].map(text => text.replaceAll("&", "&amp;").replaceAll("\"", "&quot;"));

    return `<iframe src="${src}" title="${title}" width="320" height="440" style="border: 0; border-radius: 16px; max-width: 100%" loading="lazy"></iframe>`;
  };

  return (
    <Section id="elsewhere" title={t("elsewhere")}>
      <p class="lead">{t("screenText")}</p>
      <div class="actions">
        <a id="screen-open" class="button" href={screen()}>{t("screenOpen")}</a>
        <CopyButton id="screen-copy" link={screen()} />
      </div>

      <Show when={props.today.data()}>
        {today => (
          <div class="columns embed">
            <div>
              <p class="lead">{t("widgetText")}</p>
              <div class="options">
                <label>
                  <span>{t("theme")}</span>
                  <select id="widget-theme" value={theme()} onChange={({ currentTarget }) => isTheme(currentTarget.value) && setTheme(currentTarget.value)}>
                    <For each={THEMES}>{theme => <option value={theme}>{t(THEME_NAMES[theme])}</option>}</For>
                  </select>
                </label>
              </div>
              <div class="example">
                <code id="widget-code" dir="ltr">{code(nameOf(today().day.city.names))}</code>
                <CopyButton id="widget-copy" link={code(nameOf(today().day.city.names))} label={t("copyCode")} />
              </div>
            </div>
            <div id="widget-preview" class="widget" data-theme={theme()}>
              <Block today={today()} />
            </div>
          </div>
        )}
      </Show>
    </Section>
  );
}

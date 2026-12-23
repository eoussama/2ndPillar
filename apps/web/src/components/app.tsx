import { createEffect, For, onSettled } from "solid-js";
import logo from "../assets/logo.webp";
import { API_URL, DOCS_URL } from "../config";
import { getDirection, PAGE_LANGUAGES } from "../i18n";
import { preferences, setPreferences, THEMES } from "../preferences";
import { startClock } from "../state/clock";
import { createToday } from "../state/today";
import { lang, t } from "../text";
import { getUrl } from "../url";
import { Hero } from "./hero";
import { Hijri } from "./hijri";
import { Month } from "./month";
import { Qibla } from "./qibla";
import { Subscribe } from "./subscribe";
import { CopyButton, LanguageSelect, Section } from "./ui";



const THEME_NAMES = { auto: "themeAuto", light: "themeLight", dark: "themeDark" } as const;

/**
 * @description
 * The page.
 *
 * @returns The page.
 */
export function App() {
  const today = createToday(() => preferences().city);
  const example = () => getUrl(API_URL, "timings/next", { city: preferences().city }).href;

  onSettled(startClock);

  createEffect(() => ({ lang: lang(), title: t("pageTitle") }), (page) => {
    document.documentElement.lang = page.lang;
    document.documentElement.dir = getDirection(page.lang);
    document.title = page.title;
  });

  // The styles and the color of the browser follow it.
  createEffect(() => preferences().theme, (theme) => {
    document.documentElement.dataset.theme = theme;

    for (const meta of document.querySelectorAll<HTMLMetaElement>("meta[data-scheme]")) {
      const { scheme } = meta.dataset;

      meta.media = theme === "auto" ? `(prefers-color-scheme: ${scheme})` : theme === scheme ? "all" : "not all";
    }
  });

  return (
    <>
      <a class="skip" href="#today">{t("skip")}</a>

      <header>
        <a class="brand" href="./">
          <img src={logo} width="44" height="44" alt="" />
          <span>{t("name")}</span>
        </a>
        <div class="settings">
          <LanguageSelect id="language" names={PAGE_LANGUAGES} value={lang()} label={t("language")} onPick={picked => setPreferences({ lang: picked })} />
          <select
            id="theme"
            value={preferences().theme}
            aria-label={t("theme")}
            title={t("theme")}
            onChange={({ currentTarget }) => setPreferences({ theme: THEMES.find(theme => theme === currentTarget.value) ?? "auto" })}
          >
            <For each={THEMES}>{theme => <option value={theme}>{t(THEME_NAMES[theme])}</option>}</For>
          </select>
        </div>
      </header>

      <main>
        <Hero today={today} />
        <Subscribe />
        <Month today={today} />
        <Hijri today={today} />
        <Qibla />
        <Section id="api" title={t("developers")}>
          <p class="lead">{t("apiText")}</p>
          <div class="example">
            <a id="api-example" class="scroll" dir="ltr" href={example()}>
              <b>GET</b>
              {" "}
              <code>{example()}</code>
            </a>
            <CopyButton id="api-copy" link={example()} />
          </div>
          <p class="turn">
            <a href={DOCS_URL}>{t("apiDocs")}</a>
            <a href="https://github.com/eoussama/2ndPillar">{t("apiSource")}</a>
          </p>
        </Section>
      </main>

      <footer>
        <p>{t("tagline")}</p>
        <p>{t("credits")}</p>
        <p><a href="https://to.ouss.es/tip">{t("tip")}</a></p>
      </footer>
    </>
  );
}

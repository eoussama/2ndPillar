import type { TPreferences } from "../preferences";
import { flush, For, onSettled, Show } from "solid-js";
import logo from "../assets/logo.webp";
import { API_URL, DOCS_URL, ROOT_URL } from "../config";
import { PAGE_LANGUAGES, toApiLanguage } from "../i18n";
import { getInstall, install } from "../install";
import { change, reveal } from "../motion";
import { linked, preferences, setPreferences, THEMES } from "../preferences";
import { createAhead } from "../state/ahead";
import { createPage } from "../state/page";
import { createRamadan } from "../state/ramadan";
import { createToday } from "../state/today";
import { lang, nameOf, t } from "../text";
import { getUrl } from "../url";
import { Elsewhere } from "./elsewhere";
import { Hero } from "./hero";
import { Hijri } from "./hijri";
import { Month } from "./month";
import { Qibla } from "./qibla";
import { Ramadan } from "./ramadan";
import { Subscribe } from "./subscribe";
import { CopyButton, LanguageSelect, Section } from "./ui";



const TIP_URL = "https://to.ouss.es/tip";
const THEME_NAMES = { auto: "themeAuto", light: "themeLight", dark: "themeDark" } as const;

/**
 * @description
 * The page.
 *
 * @returns The page.
 */
export function App() {
  const today = createToday(() => preferences().city);
  const ramadan = createRamadan(() => preferences().city, today);
  const example = () => getUrl(API_URL, "timings/next", { city: preferences().city }).href;

  let footer!: HTMLElement;

  // The page is another one right away, for the browser to move from what it was.
  const restyle = (changes: Partial<TPreferences>, from?: Element) => change(() => {
    setPreferences(changes);
    flush();
  }, from);

  createAhead(() => preferences().city, today);
  onSettled(() => reveal(footer));

  // The page of a city is about that city, which search engines go by. It already says so until
  // the name of the city is known.
  const title = () => {
    const city = today.data()?.day.city;

    if (linked().city === undefined) {
      return t("pageTitle");
    }

    return city && `${t("titleIn", { city: nameOf(city.names) })} · ${t("name")}`;
  };

  createPage(today, title);

  return (
    <>
      <a class="skip" href="#today">{t("skip")}</a>

      <header>
        <a class="brand" href={ROOT_URL}>
          <img src={logo} width="44" height="44" alt="" />
          <span>{t("name")}</span>
        </a>
        <div class="settings">
          <a id="support-link" class="pill" href="#support">
            <i class="icon heart" aria-hidden="true" />
            <span>{t("support")}</span>
          </a>
          <LanguageSelect id="language" names={PAGE_LANGUAGES} value={lang()} label={t("language")} onPick={picked => restyle({ lang: picked })} />
          <select
            id="theme"
            value={preferences().theme}
            aria-label={t("theme")}
            title={t("theme")}
            onChange={({ currentTarget }) => restyle({ theme: THEMES.find(theme => theme === currentTarget.value) ?? "auto" }, currentTarget)}
          >
            <For each={THEMES}>{theme => <option value={theme}>{t(THEME_NAMES[theme])}</option>}</For>
          </select>
        </div>
      </header>

      <main>
        <Hero today={today} ramadan={ramadan} />
        <Ramadan ramadan={ramadan} today={today} />
        <Subscribe />
        <Month today={today} />
        <Hijri today={today} />
        <Qibla />
        <Elsewhere />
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
        <Section id="support" title={t("support")}>
          <div class="card">
            <p class="lead">{t("supportText")}</p>
            <a id="tip" class="button" href={TIP_URL}>
              <i class="icon heart" aria-hidden="true" />
              {t("tip")}
            </a>
          </div>
        </Section>
      </main>

      <footer ref={footer}>
        <Show when={getInstall()}>
          {way => (
            <p id="install">
              {t("installText")}
              {" "}
              <Show when={way() === "button"} fallback={t("installMenu")}>
                <button type="button" class="link" onClick={install}>{t("install")}</button>
              </Show>
            </p>
          )}
        </Show>
        <p>
          {t("tagline")}
          {" "}
          {/* Only the build writes it. */}
          <Show when={import.meta.env.PROD}><a id="cities" href={`${ROOT_URL}${toApiLanguage(lang())}/`}>{t("allCities")}</a></Show>
        </p>
        <p>{t("credits")}</p>
      </footer>
    </>
  );
}

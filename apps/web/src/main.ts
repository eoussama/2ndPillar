import type { TSection } from "./sections/section";
import { API_URL, DOCS_URL } from "./config";
import { fillLanguages, find, translatePage } from "./dom";
import { isLanguage } from "./i18n";
import { preferences, setPreferences } from "./preferences";
import { events, renderConverter, startConverter } from "./sections/calendar";
import { cityList, startCity } from "./sections/city";
import { renderFeed, resetFeedLanguage, startFeed } from "./sections/feed";
import { month, startMonth } from "./sections/month";
import { qibla } from "./sections/qibla";
import { startCountdown, today } from "./sections/today";
import { getUrl } from "./url";
import "./styles/main.css";



const live = API_URL !== "";
const byCity: TSection[] = [today, month, qibla];
const sections: TSection[] = [...byCity, cityList, events];

/**
 * @description
 * Shows the page in its language.
 */
function render(): void {
  translatePage();

  if (live) {
    resetFeedLanguage();
    renderFeed();
    renderConverter();
    sections.forEach(section => section.render());
  }
}

/**
 * @description
 * Lets the language of the page be changed.
 */
function startLanguage(): void {
  const select = find<HTMLSelectElement>("language");

  fillLanguages(select);
  select.value = preferences.lang;
  select.addEventListener("change", () => {
    if (isLanguage(select.value)) {
      setPreferences({ lang: select.value });
      render();
    }
  });
}

for (const link of document.querySelectorAll<HTMLAnchorElement>("a[data-docs]")) {
  link.href = DOCS_URL;
}

document.documentElement.classList.toggle("no-api", !live);
startLanguage();

if (live) {
  find("api-example").textContent = `curl "${getUrl(API_URL, "timings/next", { city: preferences.city })}"`;

  startFeed();
  startConverter();
  startMonth();
  startCountdown(() => [month, events].forEach(section => void section.load()));
  startCity((city) => {
    setPreferences({ city });
    renderFeed();
    byCity.forEach(section => void section.load());
  });
}

render();

if (live) {
  sections.forEach(section => void section.load());
}

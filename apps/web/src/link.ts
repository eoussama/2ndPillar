import type { TCity } from "@2ndpillar/core";
import type { TPageLanguage } from "./i18n";
import type { TTheme } from "./theme";
import type { TView } from "./view";
import { resolveCityId } from "@2ndpillar/adhan";
import { ROOT_URL } from "./config";
import { isLanguage, toApiLanguage } from "./i18n";
import { getCityPath } from "./slug";
import { isTheme } from "./theme";



/**
 * @description
 * What a link to the website may ask for, for as long as the visitor does not choose something else.
 */
export type TLink = { city?: number; lang?: TPageLanguage; theme?: TTheme };

/**
 * @description
 * Whether the address of the page is the one of a city, rather than the one of the website. The
 * build writes which one it is about in the page.
 *
 * @returns Whether it is.
 */
const isCityPage = () => location.href.split(/[?#]/)[0] !== ROOT_URL && document.documentElement.dataset.city !== undefined;

/**
 * @description
 * Reads what the address of the page asks for: `/fr/tanger/`, `/?city=14&lang=fr`, or both.
 *
 * @returns What it does, without what is not valid.
 */
export function readLink(): TLink {
  const params = new URLSearchParams(location.search);
  const { lang: pageLang, dataset } = document.documentElement;
  const [city, lang] = isCityPage() ? [dataset.city, pageLang] : [];
  const [id, language, theme] = [params.get("city") ?? city, params.get("lang") ?? lang, params.get("theme")];

  return {
    ...id && /^[1-9]\d{0,5}$/.test(id) ? { city: resolveCityId(Number(id)) } : {},
    ...isLanguage(language) ? { lang: language } : {},
    ...isTheme(theme) ? { theme } : {},
  };
}

/**
 * @description
 * Changes the address of the page for it not to ask for more than what is left of a link.
 *
 * @param link What is left of it.
 */
export function writeLink(link: TLink): void {
  // The page of a city says which one it is and in which language, as long as neither changes.
  const isPage = isCityPage();
  const isSaid = isPage && link.city !== undefined && link.lang !== undefined;
  const url = new URL(isPage && !isSaid ? `${ROOT_URL}${location.search}${location.hash}` : location.href);

  for (const name of isSaid ? ["theme"] as const : ["city", "lang", "theme"] as const) {
    if (link[name] === undefined) {
      url.searchParams.delete(name);
    }
    else {
      url.searchParams.set(name, String(link[name]));
    }
  }

  if (url.href !== location.href) {
    history.replaceState(history.state, "", url);
  }
}

/**
 * @description
 * Gets the address that shows a city in a language.
 *
 * @param city The city.
 * @param city.id Its identifier.
 * @param city.names Its names.
 * @param lang The language.
 * @returns The address, the one of the page of the city when it has one.
 */
export function toLink({ id, names }: Pick<TCity, "id" | "names">, lang: TPageLanguage): string {
  const language = toApiLanguage(lang);

  // Only the build writes the pages of the cities.
  const path = import.meta.env.PROD ? getCityPath(language, names) : undefined;
  const url = new URL(path ?? "", ROOT_URL);

  if (path === undefined) {
    url.searchParams.set("city", String(id));
  }

  if (path === undefined || lang !== language) {
    url.searchParams.set("lang", lang);
  }

  return url.href;
}

/**
 * @description
 * Gets the address that shows the website as something else than a page, to whoever opens it.
 *
 * @param view What to show it as.
 * @param link What to show.
 * @returns The address.
 */
export function toView(view: TView, link: TLink): string {
  const url = new URL(ROOT_URL);

  for (const [name, value] of Object.entries({ view, ...link })) {
    url.searchParams.set(name, String(value));
  }

  return url.href;
}

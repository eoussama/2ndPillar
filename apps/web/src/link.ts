import type { TPageLanguage } from "./i18n";
import { resolveCityId } from "@2ndpillar/adhan";
import { ROOT_URL } from "./config";
import { isLanguage } from "./i18n";



/**
 * @description
 * What a link to the website may ask for, for as long as the visitor does not choose something else.
 */
export type TLink = { city?: number; lang?: TPageLanguage };

/**
 * @description
 * Reads what the address of the page asks for.
 *
 * @returns What it does, without what is not valid.
 */
export function readLink(): TLink {
  const params = new URLSearchParams(location.search);
  const [city, lang] = [params.get("city"), params.get("lang")];

  return {
    ...city && /^[1-9]\d{0,5}$/.test(city) ? { city: resolveCityId(Number(city)) } : {},
    ...isLanguage(lang) ? { lang } : {},
  };
}

/**
 * @description
 * Removes something from the address of the page, for it not to be asked for again.
 *
 * @param names What to remove.
 */
export function cleanLink(names: string[]): void {
  const url = new URL(location.href);

  if (names.some(name => url.searchParams.has(name))) {
    names.forEach(name => url.searchParams.delete(name));
    history.replaceState(history.state, "", url);
  }
}

/**
 * @description
 * Gets the address that shows a city in a language.
 *
 * @param link The city and the language.
 * @returns The address.
 */
export function toLink(link: Required<TLink>): string {
  const url = new URL(ROOT_URL);

  url.searchParams.set("city", String(link.city));
  url.searchParams.set("lang", link.lang);

  return url.href;
}

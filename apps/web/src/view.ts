/**
 * @description
 * What the website can be shown as, besides the page itself.
 */
const VIEWS = ["screen", "widget"] as const;

/**
 * @description
 * What the website is shown as: `screen` for the screen of a mosque, `widget` for a part of another website.
 */
export type TView = typeof VIEWS[number];

/**
 * @description
 * Reads what the address asks for the website to be shown as.
 *
 * @returns The view, undefined for the page itself.
 */
export function getView(): TView | undefined {
  const asked = new URLSearchParams(location.search).get("view");

  return VIEWS.find(view => view === asked);
}

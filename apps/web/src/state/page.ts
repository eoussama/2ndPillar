import type { Accessor } from "solid-js";
import type { TTodayQuery } from "./today";
import { createEffect, onSettled } from "solid-js";
import { RequestError } from "../api";
import { getDirection } from "../i18n";
import { leaveLink, preferences } from "../preferences";
import { lang } from "../text";
import { startClock } from "./clock";



/**
 * @description
 * Takes care of what every view of the website has: its clock, its title, its language and its
 * theme, and what its address asks for that does not exist.
 *
 * @param today The prayer times of the day.
 * @param title Its title, undefined for the one that is there to stay.
 */
export function createPage(today: TTodayQuery, title: Accessor<string | undefined>): void {
  onSettled(startClock);

  createEffect(() => ({ lang: lang(), title: title() }), (page) => {
    document.documentElement.lang = page.lang;
    document.documentElement.dir = getDirection(page.lang);
    document.title = page.title ?? document.title;
  });

  // The city of a link may not exist: the one of the visitor does.
  createEffect(() => today.error(), (error) => {
    if (error instanceof RequestError && error.status === 404) {
      leaveLink(["city"]);
    }
  });

  // The styles and the color of the browser follow it.
  createEffect(() => preferences().theme, (theme) => {
    document.documentElement.dataset.theme = theme;

    for (const meta of document.querySelectorAll<HTMLMetaElement>("meta[data-scheme]")) {
      const { scheme } = meta.dataset;

      meta.media = theme === "auto" ? `(prefers-color-scheme: ${scheme})` : theme === scheme ? "all" : "not all";
    }
  });
}

import type { Accessor } from "solid-js";
import type { TTodayQuery } from "./today";
import { tryCatch } from "@eoussama/core";
import { createEffect, onSettled } from "solid-js";
import { api, RequestError } from "../api";
import { getDirection } from "../i18n";
import { leaveLink, linked, preferences } from "../preferences";
import { lang, nameOf, t } from "../text";
import { startClock } from "./clock";



/**
 * @description
 * Gets the title of what is about a city.
 *
 * @param today The prayer times of the day.
 * @returns The title, undefined until the name of the city is known.
 */
export function getCityTitle(today: TTodayQuery): string | undefined {
  const city = today.data()?.day.city;

  return city && `${t("titleIn", { city: nameOf(city.names) })} · ${t("name")}`;
}

/**
 * @description
 * Goes back to the city of the visitor when the one of a link does not exist. The API has nothing
 * either about the cities there are when a month is published late, which is only worth waiting for.
 *
 * @returns A promise that resolves once it is known whether it does.
 */
async function leaveUnknownCity(): Promise<void> {
  const [, cities] = await tryCatch(api.cities());

  if (cities && !cities.some(({ id }) => id === linked().city)) {
    leaveLink(["city"]);
  }
}

/**
 * @description
 * Takes care of what every view of the website has: its clock, its title, its language and its
 * theme, and what its address asks for that does not exist.
 *
 * @param today The prayer times of the day.
 * @param title Its title, undefined for the one that is there to stay. The one of the city by default.
 */
export function createPage(today: TTodayQuery, title: Accessor<string | undefined> = () => getCityTitle(today)): void {
  onSettled(startClock);

  createEffect(() => ({ lang: lang(), title: title() }), (page) => {
    document.documentElement.lang = page.lang;
    document.documentElement.dir = getDirection(page.lang);
    document.title = page.title ?? document.title;
  });

  createEffect(() => today.error(), (error) => {
    if (error instanceof RequestError && error.status === 404) {
      void leaveUnknownCity();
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

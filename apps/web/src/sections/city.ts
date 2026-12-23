import type { TCity } from "@2ndpillar/core";
import { searchCities, sortCitiesByDistance } from "@2ndpillar/adhan";
import { api } from "../api";
import { create, find, nameOf, showFailure, t } from "../dom";
import { preferences } from "../preferences";
import { createSection } from "./section";



let cities: TCity[] = [];
let onPick: (city: number) => void = () => { };

/**
 * @description
 * The latest attempt to locate the visitor, the answers to the ones before it being ignored.
 */
let attempt = 0;

/**
 * @description
 * Picks a city.
 *
 * @param city The city.
 */
function pick(city: TCity): void {
  find<HTMLDialogElement>("city-dialog").close();
  onPick(city.id);
}

/**
 * @description
 * Lists the cities that match what is being searched for.
 */
function list(): void {
  if (cities.length === 0) {
    return;
  }

  const query = find<HTMLInputElement>("city-search").value;
  const collator = new Intl.Collator(preferences.lang);
  const found = searchCities(cities, query).sort((a, b) => collator.compare(nameOf(a.names), nameOf(b.names)));

  find("city-list").replaceChildren(...found.map((city) => {
    const button = create("button", { type: "button", onclick: () => pick(city) }, nameOf(city.names));

    if (city.id === preferences.city) {
      button.setAttribute("aria-current", "true");
    }

    return create("li", {}, button);
  }));
  find("city-none").textContent = found.length > 0 ? "" : t("noCity");
}

/**
 * @description
 * Picks the city that is the nearest to the visitor, whose position never leaves the browser.
 */
function locate(): void {
  const status = find("city-status");
  const current = ++attempt;

  status.textContent = t("locating");

  const fail = () => {
    if (current === attempt) {
      status.textContent = t("locationFailed");
    }
  };

  if (!("geolocation" in navigator)) {
    fail();

    return;
  }

  navigator.geolocation.getCurrentPosition(({ coords }) => {
    if (current !== attempt) {
      return;
    }

    const [nearest] = sortCitiesByDistance(cities, coords);

    if (nearest) {
      pick(nearest);
    }
    else {
      fail();
    }
  }, fail, { maximumAge: 600_000, timeout: 15_000 });
}

/**
 * @description
 * The list of the cities.
 */
export const cityList = createSection(
  api.cities,
  (result) => {
    cities = result;
    find<HTMLButtonElement>("city-near").disabled = false;

    // Hundreds of cities are not worth listing before they are asked for.
    if (find<HTMLDialogElement>("city-dialog").open) {
      list();
    }
  },
  (_, retry) => showFailure(find("city-list"), retry),
);

/**
 * @description
 * Lets the city be changed.
 *
 * @param change What to do once a city is picked.
 */
export function startCity(change: (city: number) => void): void {
  const dialog = find<HTMLDialogElement>("city-dialog");
  const search = find<HTMLInputElement>("city-search");

  onPick = change;

  find("city-open").addEventListener("click", () => {
    search.value = "";
    find("city-status").textContent = t("nearMePrivacy");
    dialog.showModal();
    list();
    find("city-list").querySelector("[aria-current]")?.scrollIntoView({ block: "center" });
  });

  // Whoever closes the dialog, or picks a city, is not waiting to be located anymore.
  dialog.addEventListener("close", () => attempt++);

  // A click on the dialog itself, rather than on what it contains, is one on its backdrop.
  dialog.addEventListener("click", event => event.target === dialog && dialog.close());
  search.addEventListener("input", list);
  search.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      find("city-list").querySelector("button")?.click();
    }
  });
  find("city-close").addEventListener("click", () => dialog.close());
  find("city-near").addEventListener("click", locate);
}

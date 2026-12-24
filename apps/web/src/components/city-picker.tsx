import type { TCity, TTranslation } from "@2ndpillar/core";
import { searchCities, sortCitiesByDistance } from "@2ndpillar/adhan";
import { createMemo, createSignal, For, Show } from "solid-js";
import { api } from "../api";
import { preferences, setPreferences } from "../preferences";
import { createQuery } from "../state/query";
import { lang, nameOf, t } from "../text";
import { Loaded } from "./ui";



/**
 * @description
 * The title of the page, whose city can be changed.
 *
 * @param props Its properties.
 * @param props.name The name of the city, undefined until it is known.
 * @returns The title.
 */
export function CityPicker(props: { name?: TTranslation }) {
  let dialog!: HTMLDialogElement;

  // The latest attempt to locate the visitor, the answers to the ones before it being ignored.
  let attempt = 0;

  const [isAsked, setAsked] = createSignal(false);
  const [search, setSearch] = createSignal("");
  const [status, setStatus] = createSignal<"locating" | "locationFailed" | "nearMePrivacy">("nearMePrivacy");

  // Hundreds of cities are not worth loading before they are asked for.
  const cities = createQuery(() => isAsked() || null, async () => api.cities());

  const known = () => cities.data() ?? [];

  const found = createMemo(() => {
    const collator = new Intl.Collator(lang());

    return searchCities(known(), search()).sort((a, b) => collator.compare(nameOf(a.names), nameOf(b.names)));
  });

  const parts = () => t("titleIn").split("{city}");

  const open = () => {
    setSearch("");
    setStatus("nearMePrivacy");
    setAsked(true);
    dialog.showModal();
  };

  const pick = (city: TCity) => {
    setPreferences({ city: city.id });
    dialog.close();
  };

  /**
   * Picks the city that is the nearest to the visitor, whose position never leaves the browser.
   */
  const locate = () => {
    const current = ++attempt;

    const fail = () => {
      if (current === attempt) {
        setStatus("locationFailed");
      }
    };

    setStatus("locating");

    if (!("geolocation" in navigator)) {
      fail();

      return;
    }

    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const [nearest] = sortCitiesByDistance(known(), coords);

      if (!nearest) {
        fail();
      }
      else if (current === attempt) {
        pick(nearest);
      }
    }, fail, { maximumAge: 600_000, timeout: 15_000 });
  };

  return (
    <>
      <h1>
        {parts()[0]}
        <button id="city-open" type="button" class="link" title={t("changeCity")} aria-haspopup="dialog" onClick={open}>{props.name ? nameOf(props.name) : "…"}</button>
        {parts()[1]}
      </h1>

      <dialog
        id="city-dialog"
        ref={dialog}
        aria-labelledby="city-title"
        // A click on the dialog itself, rather than on what it contains, is one on its backdrop.
        onClick={event => event.target === dialog && dialog.close()}
        // Whoever closes it, or picks a city, is not waiting to be located anymore.
        onClose={() => void attempt++}
      >
        <div class="dialog">
          <div class="dialog-head">
            <h2 id="city-title">{t("chooseCity")}</h2>
            <button type="button" class="link" onClick={() => dialog.close()}>{t("close")}</button>
          </div>

          <input
            id="city-search"
            type="search"
            autocomplete="off"
            autofocus
            aria-label={t("searchCity")}
            placeholder={t("searchCity")}
            value={search()}
            onInput={({ currentTarget }) => setSearch(currentTarget.value)}
            onKeyDown={(event) => {
              const [first] = found();

              if (event.key === "Enter" && first) {
                event.preventDefault();
                pick(first);
              }
            }}
          />

          <p class="near">
            <button id="city-near" type="button" class="link" disabled={!cities.data()} onClick={locate}>{t("nearMe")}</button>
            {" "}
            <small role="status">{t(status())}</small>
          </p>

          <Loaded query={cities}>
            {() => (
              <>
                <p id="city-none" role="status">{found().length === 0 ? t("noCity") : ""}</p>
                <ul id="city-list">
                  <For each={found()} keyed={city => city.id}>
                    {city => (
                      <li>
                        <button type="button" aria-current={city().id === preferences().city ? "true" : undefined} onClick={() => pick(city())}>{nameOf(city().names)}</button>
                      </li>
                    )}
                  </For>
                </ul>
              </>
            )}
          </Loaded>

          <Show when={!cities.data() && !cities.error()}><p class="note">…</p></Show>
        </div>
      </dialog>
    </>
  );
}

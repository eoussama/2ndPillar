import type { TCity, TTranslation } from "@2ndpillar/core";
import { searchCities } from "@2ndpillar/adhan";
import { createMemo, createSignal, For, Show } from "solid-js";
import { api } from "../api";
import { hasCity, preferences, setPreferences } from "../preferences";
import { createLocator } from "../state/locator";
import { createQuery } from "../state/query";
import { lang, nameOf, t } from "../text";
import { Loaded } from "./ui";



/**
 * @description
 * What finds the city of the visitors who did not pick one yet. The browser only asks them once they tap it.
 *
 * @param props Its properties.
 * @param props.onFound What to do with the city.
 * @returns The button.
 */
function Locate(props: { onFound: (city: TCity) => void }) {
  const { status, locate } = createLocator(async () => api.cities(), city => props.onFound(city));

  return (
    <p class="locate">
      <button id="locate" type="button" class="pill" title={t("nearMePrivacy")} onClick={locate}>
        <i class="icon" aria-hidden="true" />
        {t("useLocation")}
      </button>
      {" "}
      <small role="status">{status() ? t(status()!) : ""}</small>
    </p>
  );
}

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
  let opener!: HTMLButtonElement;

  const [isAsked, setAsked] = createSignal(false);
  const [search, setSearch] = createSignal("");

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
    setAsked(true);
    dialog.showModal();
  };

  const pick = (city: TCity) => {
    setPreferences({ city: city.id });
    dialog.close();
  };

  const { status, locate, cancel } = createLocator(async () => known(), pick);

  // The button that was tapped goes away, which would send who uses a keyboard back to the top of the page.
  const settleOn = (city: TCity) => {
    if (document.activeElement?.id === "locate") {
      opener.focus({ preventScroll: true });
    }

    pick(city);
  };

  return (
    <>
      <h1>
        {parts()[0]}
        <button id="city-open" ref={opener} type="button" class="link" title={t("changeCity")} aria-haspopup="dialog" onClick={open}>{props.name ? nameOf(props.name) : "…"}</button>
        {parts()[1]}
      </h1>

      <Show when={isSecureContext && !hasCity()}><Locate onFound={settleOn} /></Show>

      <dialog
        id="city-dialog"
        ref={dialog}
        aria-labelledby="city-title"
        // A click on the dialog itself, rather than on what it contains, is one on its backdrop.
        onClick={event => event.target === dialog && dialog.close()}
        // Whoever closes it, or picks a city, is not waiting to be located anymore.
        onClose={cancel}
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
            <small role="status">{t(status() ?? "nearMePrivacy")}</small>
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

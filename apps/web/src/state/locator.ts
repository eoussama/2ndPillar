import type { TCity } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import type { Accessor } from "solid-js";
import { sortCitiesByDistance } from "@2ndpillar/adhan";
import { tryCatch } from "@eoussama/core";
import { createSignal, onCleanup } from "solid-js";



/**
 * @description
 * What finds the city that is the nearest to the visitor.
 */
export type TLocator = {

  /**
   * @description
   * How it goes, as the name of the text that says so, null when there is nothing to say.
   */
  status: Accessor<TNullable<"locating" | "locationFailed">>;

  /**
   * @description
   * Looks for it. The browser asks the visitor first.
   */
  locate: () => Promise<void>;

  /**
   * @description
   * Gives up on it, what is found from then on being ignored.
   */
  cancel: () => void;
};

/**
 * @description
 * Asks the browser where the visitor is.
 *
 * @returns Their position, a promise that rejects when they refuse or when it cannot tell.
 */
async function getPosition(): Promise<GeolocationCoordinates> {
  const { coords } = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, { maximumAge: 600_000, timeout: 15_000 });
  });

  return coords;
}

/**
 * @description
 * Finds the city that is the nearest to the visitor, whose position never leaves the browser.
 *
 * @param load Loads the cities.
 * @param onFound What to do with the nearest one.
 * @returns What finds it.
 */
export function createLocator(load: () => Promise<TCity[]>, onFound: (city: TCity) => void): TLocator {
  const [status, setStatus] = createSignal<TNullable<"locating" | "locationFailed">>(null);

  // The latest attempt, the answers to the ones before it being ignored.
  let attempt = 0;

  const cancel = () => {
    attempt++;
    setStatus(null);
  };

  const locate = async () => {
    const current = ++attempt;

    setStatus("locating");

    const [error, found] = await tryCatch(Promise.all([getPosition(), load()]));

    if (current !== attempt) {
      return;
    }

    const [nearest] = error ? [] : sortCitiesByDistance(found[1], found[0]);

    setStatus(nearest ? null : "locationFailed");

    if (nearest) {
      onFound(nearest);
    }
  };

  onCleanup(() => void attempt++);

  return { status, locate, cancel };
}

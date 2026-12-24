import type { TCity, TCityDistance, TCoordinates } from "@2ndpillar/core";
import { getDistance, normalizeText } from "@2ndpillar/core";
import { CITIES, HABOUS_CITY_ALIASES } from "../consts";



/**
 * @description
 * Gets the identifier a city goes by, as some
 * were replaced for being duplicates.
 *
 * @param id The identifier of the city.
 * @returns The identifier the details of the city are listed under.
 */
export function resolveCityId(id: number): number {
  return HABOUS_CITY_ALIASES[id] ?? id;
}

/**
 * @description
 * Completes a published city with its names and its coordinates.
 * A city that is not known yet goes by its Arabic name in every language.
 *
 * @param city The city as published.
 * @param city.id The identifier of the city.
 * @param city.name The Arabic name of the city.
 * @returns The city, with its names and its coordinates.
 */
export function toCity({ id, name }: Pick<TCity, "id" | "name">): TCity {
  const details = CITIES[id];

  return {
    id,
    name,
    names: {
      ar: name,
      en: details?.en ?? name,
      es: details?.es ?? name,
      fr: details?.fr ?? name,
    },
    coordinates: details?.at ? { latitude: details.at[0], longitude: details.at[1] } : null,
  };
}

/**
 * @description
 * Keeps the cities whose name contains a text, in any language.
 *
 * @param cities The cities.
 * @param query The text to look for.
 * @returns The cities that match.
 */
export function searchCities<T extends TCity>(cities: ReadonlyArray<T>, query: string): T[] {
  const target = normalizeText(query);

  return cities.filter(({ names }) => Object.values(names).some(name => normalizeText(name).includes(target)));
}

/**
 * @description
 * Sorts cities from the nearest to the farthest of a position.
 * Those that could not be located come last.
 *
 * @param cities The cities.
 * @param position The position.
 * @returns The cities, from the nearest to the farthest.
 */
export function sortCitiesByDistance(cities: ReadonlyArray<TCity>, position: TCoordinates): TCityDistance[] {
  return cities
    .map(city => ({
      ...city,
      distance: city.coordinates ? Math.round(getDistance(position, city.coordinates) * 10) / 10 : null,
    }))
    .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity) || a.id - b.id);
}

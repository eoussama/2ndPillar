import { readFileSync } from "node:fs";
import { join } from "node:path";
import published from "../__fixtures__/cities.json";
import { CITIES } from "../consts";
import { resolveCityId, searchCities, sortCitiesByDistance, toCity } from "./cities.helper";
import { parseHoraires } from "./horaires.helper";



const cities = Object.entries(published).map(([id, name]) => toCity({ id: Number(id), name }));
const names = (list: Array<{ names: { en: string } }>) => list.map(city => city.names.en);

describe("cities", () => {
  it("should cover every published city", () => {
    expect(Object.entries(CITIES).map(([id, { ar }]) => [id, ar])).toEqual(Object.entries(published));
  });

  it("should be within the area the prayer times are published for", () => {
    for (const { coordinates } of cities) {
      if (coordinates) {
        expect(coordinates.latitude).toBeGreaterThan(20.7);
        expect(coordinates.latitude).toBeLessThan(36);
        expect(coordinates.longitude).toBeGreaterThan(-17.2);
        expect(coordinates.longitude).toBeLessThan(-0.9);
      }
    }
  });

  it("should be where the sun is at its highest a few minutes before the published Dhuhr", () => {
    const source = readFileSync(join(__dirname, "../__fixtures__/horaires-2026-12.js.txt"), "utf8");
    const month = parseHoraires(source);

    for (const { id, days } of month.cities) {
      const [, longitude] = CITIES[id].at ?? [];
      const [hours, minutes] = days[0].dhuhr.split(":").map(Number);

      // The equation of time is about 11 minutes on December 1st.
      const noon = 12 * 60 - (longitude ?? 0) * 4 - 11;

      expect(Math.abs(hours * 60 + minutes - 5 - noon)).toBeLessThan(2);
    }
  });
});

describe("city helpers", () => {
  it("should complete a published city", () => {
    expect(toCity({ id: 14, name: "طنجة" })).toEqual({
      id: 14,
      name: "طنجة",
      names: { ar: "طنجة", en: "Tangier", es: "Tánger", fr: "Tanger" },
      coordinates: { latitude: expect.closeTo(35.77, 1), longitude: expect.closeTo(-5.8, 1) },
    });
  });

  it("should fall back to the Arabic name of a city that is not known yet", () => {
    expect(toCity({ id: 9999, name: "مدينة" })).toEqual({
      id: 9999,
      name: "مدينة",
      names: { ar: "مدينة", en: "مدينة", es: "مدينة", fr: "مدينة" },
      coordinates: null,
    });
  });

  it("should follow the identifiers that were replaced", () => {
    expect(resolveCityId(303)).toEqual(94);
    expect(resolveCityId(1)).toEqual(1);
  });

  it("should search in any language", () => {
    expect(names(searchCities(cities, "tange"))).toEqual(["Tangier"]);
    expect(names(searchCities(cities, "FES"))).toContain("Fez");
    expect(names(searchCities(cities, "اكادير"))).toEqual(["Agadir"]);
    expect(names(searchCities(cities, "Dajla"))).toEqual(["Dakhla"]);
    expect(searchCities(cities, "atlantis")).toEqual([]);
  });

  it("should sort from the nearest to the farthest", () => {
    const sorted = sortCitiesByDistance(cities, { latitude: 33.57, longitude: -7.59 });

    expect(names(sorted).slice(0, 2)).toEqual(["Casablanca", "Mohammedia"]);
    expect(sorted[0].distance).toBeLessThan(5);
    expect(sorted.at(-1)?.distance).toBeNull();
    expect(sorted.length).toEqual(cities.length);
  });

  it("should round the distances, and sort the cities at the same one by their identifiers", () => {
    const at = { latitude: 33.57, longitude: -7.59 };
    const near = { ...cities[0], id: 7, coordinates: { latitude: 33.6, longitude: -7.6 } };
    const same = [{ ...near, id: 9 }, near, { ...near, id: 5, coordinates: null }, { ...near, id: 3, coordinates: null }];

    expect(sortCitiesByDistance(same, at).map(({ id, distance }) => [id, distance])).toEqual([[7, 3.5], [9, 3.5], [3, null], [5, null]]);
  });
});

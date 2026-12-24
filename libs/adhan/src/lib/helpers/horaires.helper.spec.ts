import { readFileSync } from "node:fs";
import { join } from "node:path";

import { HabousParseError } from "../errors";
import { findCity, getHorairesPath, parseHoraires } from "./horaires.helper";



const fixture = readFileSync(join(__dirname, "../__fixtures__/horaires-2026-12.js.txt"), "utf8");

const wrap = (month: unknown) => `(window.HORAIRES_MOIS=window.HORAIRES_MOIS||[]).push(${JSON.stringify(month)});`;

const base = {
  annee: 2026,
  mois: 2,
  fuseau: "GMT",
  cols: ["Fajr", "Chorouq", "Dhuhr", "Asr", "Maghrib", "Ishae"],
  villes: [{ c: 94, n: " تاهلة ", h: [["05:00", "06:30", "12:30", "15:30", "18:00", "19:15"]] }],
};

describe("horaires helper", () => {
  describe("getHorairesPath", () => {
    it("should build the path of a month", () => {
      expect(getHorairesPath(2026, 12)).toEqual("data/horaires-2026-12.js");
      expect(getHorairesPath(2027, 1)).toEqual("data/horaires-2027-01.js");
      expect(getHorairesPath(800, 1)).toEqual("data/horaires-0800-01.js");
    });
  });

  describe("parseHoraires", () => {
    it("should parse a month as published", () => {
      const month = parseHoraires(fixture);

      expect(month.year).toEqual(2026);
      expect(month.month).toEqual(12);
      expect(month.timezone).toEqual("GMT");
      expect(month.cities.map(city => city.id)).toEqual([1, 14, 58]);
      expect(month.cities.map(city => city.name)).toEqual(["الرباط", "طنجة", "الدار البيضاء"]);
      expect(month.cities.every(city => city.days.length === 31)).toBe(true);
    });

    it("should map every time to its prayer", () => {
      const [rabat, tangier] = parseHoraires(fixture).cities;

      expect(rabat.days[22]).toEqual({
        fajr: "05:55",
        sunrise: "07:27",
        dhuhr: "12:31",
        asr: "15:05",
        maghrib: "17:27",
        isha: "18:48",
      });

      expect(tangier.days[0]).toEqual({
        fajr: "05:39",
        sunrise: "07:10",
        dhuhr: "12:17",
        asr: "14:51",
        maghrib: "17:15",
        isha: "18:35",
      });
    });

    it("should follow the published order of the columns", () => {
      const month = parseHoraires(wrap({
        ...base,
        cols: ["Ishae", "Maghrib", "Asr", "Dhuhr", "Chorouq", "Fajr"],
        villes: [{ c: 1, n: "الرباط", h: [["19:15", "18:00", "15:30", "12:30", "06:30", "05:00"]] }],
      }));

      expect(month.cities[0].days[0]).toEqual({
        fajr: "05:00",
        sunrise: "06:30",
        dhuhr: "12:30",
        asr: "15:30",
        maghrib: "18:00",
        isha: "19:15",
      });
    });

    it("should trim the names and default the time zone", () => {
      const month = parseHoraires(wrap({ ...base, fuseau: undefined }));

      expect(month.timezone).toEqual("GMT");
      expect(month.cities[0].name).toEqual("تاهلة");
      expect(parseHoraires(wrap({ ...base, fuseau: "GMT+1" })).timezone).toEqual("GMT+1");
      expect(parseHoraires(wrap({ ...base, fuseau: 1 })).timezone).toEqual("GMT");
    });

    it("should not depend on how the script is spaced", () => {
      const month = parseHoraires(wrap(base));
      const json = JSON.stringify(base, null, 2);

      expect(parseHoraires(`\n  x.push( ${json} ) ; \n`)).toEqual(month);
      expect(parseHoraires(`x.push(${json})`)).toEqual(month);
      expect(() => parseHoraires(`x.push(${json}); y();`)).toThrow("No month found");
    });

    it("should take any month, and any number of days it can have", () => {
      const [day] = base.villes[0].h;
      const parse = (mois: number, length: number) =>
        parseHoraires(wrap({ ...base, mois, villes: [{ c: 1, n: "x", h: Array.from({ length }).fill(day) }] })).cities[0].days;

      expect(parse(1, 31)).toHaveLength(31);
      expect(parse(2, 28)).toHaveLength(28);
      expect(parse(12, 31)).toHaveLength(31);
    });

    it("should reject what does not have the expected shape", () => {
      const day = base.villes[0].h[0];

      expect(() => parseHoraires("")).toThrow(HabousParseError);
      expect(() => parseHoraires("")).toThrow(expect.objectContaining({ name: "HabousParseError" }));
      expect(() => parseHoraires(undefined as unknown as string)).toThrow(HabousParseError);
      expect(() => parseHoraires("<html>404 Not Found</html>")).toThrow("No month found");
      expect(() => parseHoraires("x.push({annee:2026});")).toThrow("The month is not valid JSON");

      for (const change of [{ mois: 13 }, { mois: 0 }, { mois: 1.5 }, { mois: "2" }, { annee: "2026" }, { annee: 2026.5 }]) {
        expect(() => parseHoraires(wrap({ ...base, ...change }))).toThrow("Invalid year or month");
      }

      for (const change of [{ villes: [] }, { villes: undefined }, { cols: undefined }]) {
        expect(() => parseHoraires(wrap({ ...base, ...change }))).toThrow("Missing columns or cities");
      }

      expect(() => parseHoraires(wrap({ ...base, cols: ["Fajr"] }))).toThrow("Missing column: Chorouq");

      for (const city of [null, { c: "1", n: "x", h: [day] }, { c: 1, h: [day] }, { c: 1, n: "x" }]) {
        expect(() => parseHoraires(wrap({ ...base, villes: [city] }))).toThrow("Invalid city");
      }

      expect(() => parseHoraires(wrap({ ...base, villes: [{ c: 1, n: "x", h: [] }] }))).toThrow("Unexpected number of days");
      expect(() => parseHoraires(wrap({ ...base, villes: [{ c: 1, n: "x", h: Array.from({ length: 29 }).fill(day) }] }))).toThrow("Unexpected number of days");
      expect(() => parseHoraires(wrap({ ...base, villes: [{ c: 1, n: "x", h: [["5:00", ...day.slice(1)]] }] }))).toThrow("Invalid time for city 1 on day 1");
      expect(() => parseHoraires(wrap({ ...base, villes: [{ c: 1, n: "x", h: [["25:00", ...day.slice(1)]] }] }))).toThrow("Invalid time");
      expect(() => parseHoraires(wrap({ ...base, villes: [{ c: 1, n: "x", h: [["05:00:00", ...day.slice(1)]] }] }))).toThrow("Invalid time");
      expect(() => parseHoraires(wrap({ ...base, villes: [{ c: 1, n: "x", h: [["à 05:00", ...day.slice(1)]] }] }))).toThrow("Invalid time");
      expect(() => parseHoraires(wrap({ ...base, villes: [{ c: 1, n: "x", h: [[["05:00"], ...day.slice(1)]] }] }))).toThrow("Invalid time");
      expect(() => parseHoraires(wrap({ ...base, villes: [{ c: 1, n: "x", h: [day, day.slice(1)] }] }))).toThrow("Invalid time for city 1 on day 2");
      expect(() => parseHoraires(wrap({ ...base, villes: [{ c: 1, n: "x", h: [null] }] }))).toThrow("Invalid time for city 1 on day 1");
    });
  });

  describe("findCity", () => {
    const month = parseHoraires(wrap(base));

    it("should find a city by its identifier", () => {
      expect(findCity(month, 94)?.name).toEqual("تاهلة");
      expect(findCity(month, 2)).toBeNull();
    });

    it("should follow the identifiers that were replaced", () => {
      expect(findCity(month, 303)?.id).toEqual(94);
    });
  });
});

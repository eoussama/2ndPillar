import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseHijri } from "./hijri.helper";



const fixture = readFileSync(join(__dirname, "../__fixtures__/hijri.js.txt"), "utf8");

describe("hijri helper", () => {
  describe("parseHijri", () => {
    it("should parse the month starts as published", () => {
      expect(parseHijri(fixture)).toEqual([
        { year: 1448, month: 4, start: "2026-09-13", length: 30 },
        { year: 1448, month: 5, start: "2026-10-13", length: 29 },
        { year: 1448, month: 6, start: "2026-11-11", length: 30 },
        { year: 1448, month: 7, start: "2026-12-11", length: null },
      ]);
    });

    it("should not depend on the order of the keys nor on the quotes", () => {
      const source = "window.HIJRI = { mois: [ { annee: 1448, duree: 29, mois: 8, debut: \"2027-01-10\" } ] };";

      expect(parseHijri(source)).toEqual([{ year: 1448, month: 8, start: "2027-01-10", length: 29 }]);
    });

    it("should sort the month starts", () => {
      const source = `
        { debut: '2026-12-11', mois: 7, annee: 1448, duree: null },
        { debut: '2026-11-11', mois: 6, annee: 1448, duree: 30 }
      `;

      expect(parseHijri(source).map(anchor => anchor.month)).toEqual([6, 7]);
    });

    it("should skip what is commented out or does not have the expected shape", () => {
      const source = `
        // { debut: '2026-08-14', mois: 3, annee: 1448, duree: 30 },
        /* { debut: '2026-07-15', mois: 2, annee: 1448, duree: 30 } */
        { debut: '2026-13-45', mois: 4, annee: 1448, duree: 30 },
        { debut: '2026-10-13', mois: 14, annee: 1448, duree: 29 },
        { debut: '2026-11-11', mois: 6, duree: 30 },
        { debut: '2026-12-11', mois: 7, annee: 1448, duree: 31 }
      `;

      expect(parseHijri(source)).toEqual([{ year: 1448, month: 7, start: "2026-12-11", length: null }]);
    });

    it("should need the year, the month and its start, and do without the length", () => {
      const entry = { annee: "1448", mois: "7", debut: "'2026-12-11'", duree: "30" };
      const parse = (change: Partial<typeof entry>) =>
        parseHijri(`{ ${Object.entries({ ...entry, ...change }).filter(([, value]) => value).map(pair => pair.join(": ")).join(", ")} }`);

      expect(parse({})).toEqual([{ year: 1448, month: 7, start: "2026-12-11", length: 30 }]);
      expect(parse({ duree: "" })).toEqual([{ year: 1448, month: 7, start: "2026-12-11", length: null }]);
      expect(parse({ annee: "" })).toEqual([]);
      expect(parse({ mois: "" })).toEqual([]);
      expect(parse({ debut: "" })).toEqual([]);
      expect(parse({ annee: "0" })).toEqual([]);
      expect(parse({ annee: "1" })).toHaveLength(1);
      expect(parse({ mois: "0" })).toEqual([]);
      expect(parse({ mois: "1" })).toHaveLength(1);
      expect(parse({ mois: "12" })).toHaveLength(1);
    });

    it("should not mistake a key for another, however they are spaced", () => {
      const source = "{ fin_debut:'2020-01-01',debut : '2026-12-11',nb_mois:1,mois:7,vieille_annee:1,annee  :  1448,ex_duree:30,duree : 29 }";

      expect(parseHijri(source)).toEqual([{ year: 1448, month: 7, start: "2026-12-11", length: 29 }]);
    });

    it("should return nothing when there is nothing to parse", () => {
      expect(parseHijri("")).toEqual([]);
      expect(parseHijri(undefined as unknown as string)).toEqual([]);
      expect(parseHijri("<html>404 Not Found</html>")).toEqual([]);
    });
  });
});

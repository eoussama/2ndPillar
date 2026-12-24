import type { THijriAnchor } from "./types";
import { formatDate, fromEpochDay, fromMonthIndex, toEpochDay, toMonthIndex } from "./helpers";
import { HijriCalendar } from "./hijri-calendar";

const toGregorian = (epochDay: number) => formatDate(fromEpochDay(epochDay));

/**
 * Month starts as announced by the Moroccan Ministry of Habous.
 */
const anchors: THijriAnchor[] = [
  { year: 1448, month: 4, start: "2026-09-13", length: 30 },
  { year: 1448, month: 5, start: "2026-10-13", length: 29 },
  { year: 1448, month: 6, start: "2026-11-11", length: 30 },
  { year: 1448, month: 7, start: "2026-12-11", length: null },
];

describe("hijriCalendar", () => {
  describe("calculated", () => {
    const calendar = new HijriCalendar();

    it("should convert known Gregorian dates", () => {
      expect(calendar.toHijri(toEpochDay(2024, 7, 7))).toEqual({ year: 1446, month: 1, day: 1, estimated: true });
      expect(calendar.toHijri(toEpochDay(2024, 4, 10))).toEqual({ year: 1445, month: 10, day: 1, estimated: true });
      expect(calendar.toHijri(toEpochDay(2025, 3, 1))).toEqual({ year: 1446, month: 9, day: 1, estimated: true });
    });

    it("should convert known Hijri dates", () => {
      expect(toGregorian(calendar.toEpochDay({ year: 1446, month: 1, day: 1 }))).toEqual("2024-07-07");
      expect(toGregorian(calendar.toEpochDay({ year: 1445, month: 10, day: 1 }))).toEqual("2024-04-10");
    });

    it("should round-trip every day of a few years", () => {
      const start = toEpochDay(2020, 1, 1);
      const end = toEpochDay(2030, 1, 1);

      for (let epochDay = start; epochDay < end; epochDay++) {
        expect(calendar.toEpochDay(calendar.toHijri(epochDay))).toEqual(epochDay);
      }
    });

    it("should only have months of 29 or 30 days", () => {
      for (let year = 1440; year <= 1460; year++) {
        for (let month = 1; month <= 12; month++) {
          expect([29, 30]).toContain(calendar.getMonthLength(year, month));
        }
      }
    });

    it("should reject dates that do not exist", () => {
      expect(() => calendar.toEpochDay({ year: 1446, month: 13, day: 1 })).toThrow(RangeError);
      expect(() => calendar.toEpochDay({ year: 1446, month: 1, day: 31 })).toThrow(RangeError);
      expect(() => calendar.toEpochDay({ year: 1446, month: 1, day: 0 })).toThrow(RangeError);
      expect(() => calendar.toEpochDay({ year: 1446, month: 0, day: 1 })).toThrow("Invalid Hijri date: 1446-0-1");
      expect(() => calendar.toEpochDay({ year: 1446.5, month: 1, day: 1 })).toThrow(RangeError);
      expect(() => calendar.toEpochDay({ year: 1446, month: 1.5, day: 1 })).toThrow(RangeError);
      expect(() => calendar.toEpochDay({ year: 1446, month: 1, day: 1.5 })).toThrow(RangeError);
    });
  });

  describe("announced", () => {
    const calendar = new HijriCalendar(anchors);

    it("should use the announced month starts", () => {
      expect(toGregorian(calendar.getMonthStart(1448, 4))).toEqual("2026-09-13");
      expect(toGregorian(calendar.getMonthStart(1448, 5))).toEqual("2026-10-13");
      expect(toGregorian(calendar.getMonthStart(1448, 6))).toEqual("2026-11-11");
      expect(toGregorian(calendar.getMonthStart(1448, 7))).toEqual("2026-12-11");
    });

    it("should use the announced month lengths", () => {
      expect(calendar.getMonthLength(1448, 4)).toEqual(30);
      expect(calendar.getMonthLength(1448, 5)).toEqual(29);
      expect(calendar.getMonthLength(1448, 6)).toEqual(30);
    });

    it("should convert dates of announced months", () => {
      expect(calendar.toHijri(toEpochDay(2026, 12, 23))).toEqual({ year: 1448, month: 7, day: 13, estimated: false });
      expect(calendar.toHijri(toEpochDay(2026, 9, 13))).toEqual({ year: 1448, month: 4, day: 1, estimated: false });
      expect(toGregorian(calendar.toEpochDay({ year: 1448, month: 6, day: 30 }))).toEqual("2026-12-10");
    });

    it("should flag what was not announced", () => {
      expect(calendar.isEstimated(1448, 3)).toBe(true);
      expect(calendar.isEstimated(1448, 4)).toBe(false);
      expect(calendar.isEstimated(1448, 6, 30)).toBe(false);

      // The last announced month has no known length yet.
      expect(calendar.isEstimated(1448, 7)).toBe(true);
      expect(calendar.isEstimated(1448, 7, 29)).toBe(false);
      expect(calendar.isEstimated(1448, 7, 30)).toBe(true);
      expect(calendar.isEstimated(1448, 8)).toBe(true);
    });

    it("should keep the months around the announced ones continuous", () => {
      const start = toEpochDay(2025, 1, 1);
      const end = toEpochDay(2029, 1, 1);
      let previous = calendar.toHijri(start - 1);

      for (let epochDay = start; epochDay < end; epochDay++) {
        const current = calendar.toHijri(epochDay);
        const sameMonth = current.year === previous.year && current.month === previous.month;

        if (sameMonth) {
          expect(current.day).toEqual(previous.day + 1);
        }
        else {
          expect(current.day).toEqual(1);
          expect([29, 30]).toContain(previous.day);
          expect(current.year * 12 + current.month).toEqual(previous.year * 12 + previous.month + 1);
        }

        expect(calendar.toEpochDay(current)).toEqual(epochDay);
        previous = current;
      }
    });

    it("should only have months of 29 or 30 days between announced ones that are far apart", () => {
      const calculated = new HijriCalendar();

      for (const month of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
        for (const drift of [-1, 0, 1]) {
          const start = toGregorian(calculated.getMonthStart(1450, month) + drift);
          const apart = new HijriCalendar([...anchors, { year: 1450, month, start, length: null }]);

          for (let index = 0; index < 48; index++) {
            expect([29, 30]).toContain(apart.getMonthLength(1448 + Math.floor(index / 12), index % 12 + 1));
          }

          expect(toGregorian(apart.getMonthStart(1450, month))).toEqual(start);
          expect(apart.getMonthStart(1449, 6)).toEqual(calculated.getMonthStart(1449, 6));
        }
      }
    });

    it("should match the calculated calendar away from the announced months", () => {
      const calculated = new HijriCalendar();

      expect(calendar.getMonthStart(1440, 1)).toEqual(calculated.getMonthStart(1440, 1));
      expect(calendar.getMonthStart(1460, 1)).toEqual(calculated.getMonthStart(1460, 1));
    });

    it("should start the next month after the length of an announced one", () => {
      const lengthOf = (length: THijriAnchor["length"]) => {
        const announced = new HijriCalendar([{ year: 1448, month: 7, start: "2026-12-11", length }]);

        return { length: announced.getMonthLength(1448, 7), estimated: announced.isEstimated(1448, 8, 1) };
      };

      expect(lengthOf(29)).toEqual({ length: 29, estimated: false });
      expect(lengthOf(30)).toEqual({ length: 30, estimated: false });

      // Neither the length of a month nor known yet.
      expect(lengthOf(31 as 30)).toMatchObject({ estimated: true });
      expect(lengthOf(null)).toMatchObject({ estimated: true });
    });

    it("should go by the start of a month rather than by the length of the previous one", () => {
      const contradictory = new HijriCalendar([
        { year: 1448, month: 6, start: "2026-11-11", length: 29 },
        { year: 1448, month: 7, start: "2026-12-11", length: null },
      ]);

      expect(toGregorian(contradictory.getMonthStart(1448, 7))).toEqual("2026-12-11");
    });

    it("should not depend on the order of the announcements", () => {
      const reversed = new HijriCalendar(anchors.toReversed());

      for (let month = 1; month <= 12; month++) {
        expect(reversed.getMonthStart(1448, month)).toEqual(calendar.getMonthStart(1448, month));
      }
    });

    it("should only move as far as the sighting of the moon may", () => {
      const calculated = new HijriCalendar().getMonthStart(1448, 7);
      const announce = (drift: number) => new HijriCalendar([{ year: 1448, month: 7, start: toGregorian(calculated + drift), length: null }]).getMonthStart(1448, 7) - calculated;

      expect([-4, -3, 3, 4].map(announce)).toEqual([0, -3, 3, 0]);
    });

    it("should ignore announcements about months that do not exist", () => {
      const calculated = new HijriCalendar();
      const next = toGregorian(calculated.getMonthStart(1449, 1) + 1);
      const previous = toGregorian(calculated.getMonthStart(1447, 12) + 1);

      const broken = new HijriCalendar([
        // What these would be if months could go past the end of their year.
        { year: 1448, month: 13, start: next, length: 30 },
        { year: 1448, month: 0, start: previous, length: 30 },
        { year: 1447.5, month: 7, start: toGregorian(calculated.getMonthStart(1448, 1) + 1), length: 30 },
        { year: 1448, month: 7.5, start: "2026-12-26", length: 30 },
      ]);

      for (let index = 0; index < 36; index++) {
        const { year, month } = fromMonthIndex(toMonthIndex(1447, 1) + index);

        expect(broken.getMonthStart(year, month)).toEqual(calculated.getMonthStart(year, month));
        expect(broken.isEstimated(year, month)).toBe(true);
      }
    });

    it("should ignore announcements that cannot be right", () => {
      const broken = new HijriCalendar([
        { year: 1448, month: 7, start: "2026-06-01", length: null },
        { year: 1448, month: 13, start: "2026-12-11", length: null },
        { year: 1448, month: 8, start: "soon", length: null },
      ]);

      expect(broken.getMonthStart(1448, 7)).toEqual(new HijriCalendar().getMonthStart(1448, 7));
      expect(broken.isEstimated(1448, 7)).toBe(true);
    });
  });

  describe("isSupported", () => {
    it("should bound the supported years", () => {
      expect(HijriCalendar.isSupported(1448)).toBe(true);
      expect(HijriCalendar.isSupported(1318)).toBe(true);
      expect(HijriCalendar.isSupported(1500)).toBe(true);
      expect(HijriCalendar.isSupported(1317)).toBe(false);
      expect(HijriCalendar.isSupported(1501)).toBe(false);
      expect(HijriCalendar.isSupported(1448.5)).toBe(false);
    });
  });
});

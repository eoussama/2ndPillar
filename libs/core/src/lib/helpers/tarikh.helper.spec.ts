import { Language } from "../enums";
import { HijriCalendar } from "../hijri-calendar";
import { toEpochDay } from "./date.helper";
import { formatTarikh, getCalendarMonth, getCalendarYear, getEvents, getFastingDays, toGregorianMonth, toHijriMonth, toTarikh } from "./tarikh.helper";



const calendar = new HijriCalendar([
  { year: 1448, month: 6, start: "2026-11-11", length: 30 },
  { year: 1448, month: 7, start: "2026-12-11", length: null },
]);

const today = toEpochDay(2026, 12, 23);

describe("tarikh helper", () => {
  describe("toTarikh", () => {
    it("should detail both dates", () => {
      const tarikh = toTarikh(calendar, today);

      expect(tarikh.timestamp).toEqual(Date.UTC(2026, 11, 23) / 1000);
      expect(tarikh.estimated).toBe(false);

      expect(tarikh.hijri.date).toEqual("1448-07-13");
      expect(tarikh.hijri.year).toEqual(1448);
      expect(tarikh.hijri.month).toEqual({ number: 7, name: { ar: "رجب", en: "Rajab", es: "Rayab", fr: "Rajab" } });
      expect(tarikh.hijri.day.monthDay).toEqual(13);

      expect(tarikh.gregorian.date).toEqual("2026-12-23");
      expect(tarikh.gregorian.month.number).toEqual(12);
      expect(tarikh.gregorian.month.name.ar).toEqual("دجنبر");
      expect(tarikh.gregorian.day).toEqual({
        weekDay: 3,
        monthDay: 23,
        name: { ar: "الأربعاء", en: "Wednesday", es: "Miércoles", fr: "Mercredi" },
      });
    });
  });

  describe("months", () => {
    it("should name the months of both calendars", () => {
      expect(toHijriMonth(9)).toMatchObject({ number: 9, name: { en: "Ramadan" } });
      expect(toGregorianMonth(12)).toMatchObject({ number: 12, name: { en: "December" } });
    });
  });

  describe("getEvents", () => {
    it("should list the notable dates of a year in order", () => {
      const events = getEvents(calendar, 1448, today);
      const timestamps = events.map(event => event.date.timestamp);

      expect(events.length).toEqual(10);
      expect(timestamps).toEqual([...timestamps].sort((a, b) => a - b));
      expect(events.every(event => event.date.hijri.year === 1448)).toBe(true);
    });

    it("should count the days left", () => {
      const events = getEvents(calendar, 1448, today);
      const isra = events.find(event => event.id === "isra-miraj");
      const newYear = events.find(event => event.id === "new-year");

      expect(isra?.date.hijri.date).toEqual("1448-07-27");
      expect(isra?.date.gregorian.date).toEqual("2027-01-06");
      expect(isra?.daysLeft).toEqual(14);
      expect(isra?.name).toMatchObject({ ar: expect.any(String), en: expect.stringMatching(/Isra/) });
      expect(newYear?.daysLeft).toBeLessThan(0);
    });
  });

  describe("getFastingDays", () => {
    const days = getFastingDays(calendar, 1448);
    const find = (hijri: string) => days.find(({ date }) => date.hijri.date === hijri);

    it("should list Ashura, the Day of Arafah, the white days, the Mondays and the Thursdays, in order", () => {
      const timestamps = days.map(({ date }) => date.timestamp);

      expect(timestamps).toEqual([...new Set(timestamps)].sort((a, b) => a - b));
      expect(days.every(({ date, reasons }) => {
        const { monthDay, weekDay } = date.hijri.day;
        const expected = [date.hijri.date === "1448-01-10" && "ashura", date.hijri.date === "1448-12-09" && "arafah", [13, 14, 15].includes(monthDay) && "white", weekDay === 1 && "monday", weekDay === 4 && "thursday"].filter(Boolean);

        return reasons.length > 0 && JSON.stringify(reasons) === JSON.stringify(expected);
      })).toBe(true);

      // Wednesday to Friday, December 23 to 25.
      expect(["1448-07-12", "1448-07-13", "1448-07-14", "1448-07-15", "1448-07-16"].map(date => find(date)?.reasons))
        .toEqual([undefined, ["white"], ["white", "thursday"], ["white"], undefined]);
      expect(find("1448-07-18")).toMatchObject({ date: { gregorian: { date: "2026-12-28" } }, reasons: ["monday"] });
    });

    it("should have the notable dates it is recommended to fast, every year", () => {
      for (let year = 1440; year <= 1460; year++) {
        const events = getEvents(calendar, year, today);

        for (const id of ["ashura", "arafah"]) {
          const { date } = events.find(event => event.id === id)!;

          expect(getFastingDays(calendar, year).find(({ reasons }) => reasons[0] === id)?.date).toEqual(date);
        }
      }
    });

    it("should go from the first day of the year to the last", () => {
      const all = [1447, 1448, 1449].flatMap(year => getFastingDays(calendar, year).map(({ date }) => date.timestamp));

      expect(all).toEqual([...new Set(all)].sort((a, b) => a - b));
      expect(days[0].date.hijri.year).toEqual(1448);
      expect(days.at(-1)?.date.hijri).toMatchObject({ year: 1448, month: { number: 12 } });
      expect(days.filter(({ reasons }) => reasons.includes("white")).length).toEqual(11 * 3 - 1);
    });

    it("should leave out Ramadan, both Eids and the days that follow the second one", () => {
      const years = Array.from({ length: 60 }, (_, index) => getFastingDays(calendar, 1430 + index)).flat().map(({ date }) => date.hijri.date.slice(5));

      expect(years.filter(date => /^(?:09-\d\d|10-01|12-1[0-3])$/.test(date))).toEqual([]);
      expect(years).toEqual(expect.arrayContaining(["08-29", "10-02", "12-09", "12-14", "12-15"]));
    });
  });

  describe("getCalendarMonth", () => {
    it("should list every day of the month", () => {
      const month = getCalendarMonth(calendar, 1448, 6, today);

      expect(month.year).toEqual(1448);
      expect(month.month.number).toEqual(6);
      expect(month.length).toEqual(30);
      expect(month.start).toEqual("2026-11-11");
      expect(month.end).toEqual("2026-12-10");
      expect(month.estimated).toBe(false);
      expect(month.days.length).toEqual(30);
      expect(month.days[0].hijri.date).toEqual("1448-06-01");
      expect(month.days[29].gregorian.date).toEqual("2026-12-10");
      expect(month.events).toEqual([]);
    });

    it("should attach the notable dates of the month", () => {
      const month = getCalendarMonth(calendar, 1448, 7, today);

      expect(month.events.map(event => event.id)).toEqual(["isra-miraj"]);
    });
  });

  describe("getCalendarYear", () => {
    it("should summarize the twelve months", () => {
      const year = getCalendarYear(calendar, 1448);

      expect(year.year).toEqual(1448);
      expect(year.months.length).toEqual(12);
      expect([354, 355]).toContain(year.length);
      expect(year.months[5].estimated).toBe(false);
      expect(year.months[0].estimated).toBe(true);
    });
  });

  describe("formatTarikh", () => {
    it("should follow the habits of every language", () => {
      const { hijri, gregorian } = toTarikh(calendar, today);

      expect(formatTarikh(hijri, Language.English)).toEqual("13 Rajab 1448");
      expect(formatTarikh(hijri, Language.Arabic)).toEqual("13 رجب 1448");
      expect(formatTarikh(gregorian, Language.French)).toEqual("23 décembre 2026");
      expect(formatTarikh(gregorian, Language.Spanish)).toEqual("23 de diciembre de 2026");
    });
  });
});

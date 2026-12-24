import { Language } from "../enums";
import { HijriCalendar } from "../hijri-calendar";
import { toEpochDay } from "./date.helper";
import { formatTarikh, getCalendarMonth, getCalendarYear, getEvents, toGregorianMonth, toHijriMonth, toTarikh } from "./tarikh.helper";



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

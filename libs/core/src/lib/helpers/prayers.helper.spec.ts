import { HijriCalendar } from "../hijri-calendar";
import { toEpochDay } from "./date.helper";
import { findNextPrayer, getDayTimes } from "./prayers.helper";
import { toTarikh } from "./tarikh.helper";



describe("prayers helper", () => {
  const prayers = { fajr: "05:41", dhuhr: "12:21", asr: "15:00", maghrib: "17:22", isha: "18:42" };
  const getDay = (day: number) => ({ date: toTarikh(new HijriCalendar(), toEpochDay(2026, 12, day)), sunrise: "07:11", prayers });

  describe("getDayTimes", () => {
    it("should list the prayers and the sunrise in order", () => {
      expect(getDayTimes(getDay(23)).map(({ id, time }) => [id, time])).toEqual([
        ["fajr", "05:41"],
        ["sunrise", "07:11"],
        ["dhuhr", "12:21"],
        ["asr", "15:00"],
        ["maghrib", "17:22"],
        ["isha", "18:42"],
      ]);
    });

    it("should name the Friday prayer on Fridays only", () => {
      expect(getDayTimes(getDay(24)).map(({ name }) => name.en)).toContain("Dhuhr");
      expect(getDayTimes(getDay(25)).map(({ name }) => name.en)).toEqual(["Fajr", "Sunrise", "Jumuah", "Asr", "Maghrib", "Isha"]);
    });
  });

  describe("findNextPrayer", () => {
    const names = { ar: "طنجة", en: "Tangier", es: "Tánger", fr: "Tanger" };
    const day = { ...getDay(23), city: { id: 14, name: "طنجة", names, coordinates: null }, timezone: "GMT" };
    const at = (hour: number, minute = 0) => Date.UTC(2026, 11, 23, hour, minute) / 1_000;

    it("should tell all there is about it", () => {
      expect(findNextPrayer(day, 0, at(11, 21))).toEqual({
        city: day.city,
        timezone: "GMT",
        prayer: "dhuhr",
        name: getDayTimes(day)[2].name,
        date: day.date,
        time: "12:21",
        timestamp: at(12, 21),
        secondsLeft: 3_600,
      });
    });

    it("should not take the sunrise for a prayer", () => {
      expect(findNextPrayer(day, 0, at(6))?.prayer).toEqual("dhuhr");
    });

    it("should move on at the very time of a prayer, until there is none left", () => {
      expect(findNextPrayer(day, 0, at(5, 41) - 1)?.prayer).toEqual("fajr");
      expect(findNextPrayer(day, 0, at(17, 22))?.prayer).toEqual("isha");
      expect(findNextPrayer(day, 0, at(18, 42))).toBeNull();
    });

    it("should follow the time zone", () => {
      expect(findNextPrayer(day, 60, at(12))).toMatchObject({ prayer: "asr", timestamp: at(14) });
    });
  });
});

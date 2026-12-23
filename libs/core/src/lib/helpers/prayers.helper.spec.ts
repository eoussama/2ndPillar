import { HijriCalendar } from "../hijri-calendar";
import { toEpochDay } from "./date.helper";
import { getDayTimes } from "./prayers.helper";
import { toTarikh } from "./tarikh.helper";



describe("getDayTimes", () => {
  const prayers = { fajr: "05:41", dhuhr: "12:21", asr: "15:00", maghrib: "17:22", isha: "18:42" };
  const list = (day: number) => getDayTimes({ date: toTarikh(new HijriCalendar(), toEpochDay(2026, 12, day)), sunrise: "07:11", prayers });

  it("should list the prayers and the sunrise in order", () => {
    expect(list(23).map(({ id, time }) => [id, time])).toEqual([
      ["fajr", "05:41"],
      ["sunrise", "07:11"],
      ["dhuhr", "12:21"],
      ["asr", "15:00"],
      ["maghrib", "17:22"],
      ["isha", "18:42"],
    ]);
  });

  it("should name the Friday prayer on Fridays only", () => {
    expect(list(24).map(({ name }) => name.en)).toContain("Dhuhr");
    expect(list(25).map(({ name }) => name.en)).toEqual(["Fajr", "Sunrise", "Jumuah", "Asr", "Maghrib", "Isha"]);
  });
});

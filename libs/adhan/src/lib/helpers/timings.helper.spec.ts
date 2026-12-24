import { HijriCalendar, toEpochDay, toTarikh } from "@2ndpillar/core";

import { toPrayerTimes } from "./timings.helper";



describe("timings helper", () => {
  describe("toPrayerTimes", () => {
    it("should separate the sunrise from the prayers", () => {
      const date = toTarikh(new HijriCalendar(), toEpochDay(2026, 12, 23));
      const times = { fajr: "05:55", sunrise: "07:27", dhuhr: "12:31", asr: "15:05", maghrib: "17:27", isha: "18:48" };

      expect(toPrayerTimes(date, times)).toEqual({
        date,
        sunrise: "07:27",
        prayers: { fajr: "05:55", dhuhr: "12:31", asr: "15:05", maghrib: "17:27", isha: "18:48" },
      });
    });
  });
});

import { toEpochDay } from "@2ndpillar/core";

import { calendar } from "../../testing";
import { DateService } from "../date";
import { CalendarService } from "./calendar.service";



describe("calendarService", () => {
  const service = new CalendarService({
    getCalendar: async () => calendar,
    getToday: () => toEpochDay(2026, 12, 23),
  } as DateService);

  describe("getMonth", () => {
    it("should get the current month", async () => {
      const month = await service.getMonth();

      expect(month.year).toEqual(1448);
      expect(month.month.number).toEqual(7);
      expect(month.start).toEqual("2026-12-11");
      expect(month.days.length).toEqual(month.length);
      expect(month.days[12].gregorian.date).toEqual("2026-12-23");
      expect(month.events.map(event => event.id)).toEqual(["isra-miraj"]);
    });

    it("should get a target month", async () => {
      const month = await service.getMonth(1448, 6);

      expect(month.month.name.en).toEqual("Jumada al-Akhirah");
      expect(month.length).toEqual(30);
      expect(month.start).toEqual("2026-11-11");
      expect(month.end).toEqual("2026-12-10");
      expect(month.estimated).toBe(false);
    });
  });

  describe("getYear", () => {
    it("should get the months of a year", async () => {
      const year = await service.getYear(1448);

      expect(year.year).toEqual(1448);
      expect(year.months.map(month => month.month.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      expect(year.months[5].start).toEqual("2026-11-11");
      expect(year.months[6].start).toEqual("2026-12-11");
    });
  });
});

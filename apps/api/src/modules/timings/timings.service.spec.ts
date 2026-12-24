import { BadGatewayException, BadRequestException, NotFoundException } from "@nestjs/common";

import { buildMonth, calendar, NOW } from "../../testing";
import { DateService } from "../date";
import { HabousService } from "../habous";
import { TimingsService } from "./timings.service";



describe("timingsService", () => {
  let service: TimingsService;
  let getMonth: jest.Mock;

  beforeEach(() => {
    jest.spyOn(Date, "now").mockReturnValue(NOW);

    getMonth = jest.fn(async (year: number, month: number) => {
      if (year !== 2026 || month !== 12) {
        return null;
      }

      return buildMonth();
    });

    const habousService = { getMonth, getCalendar: async () => calendar } as unknown as HabousService;
    const dateService = new DateService(habousService);

    service = new TimingsService(dateService, habousService);
  });

  afterEach(() => jest.restoreAllMocks());

  describe("getCities", () => {
    it("should list the cities of the current month", async () => {
      expect(await service.getCities()).toEqual([
        expect.objectContaining({ id: 14, name: "طنجة" }),
        expect.objectContaining({ id: 94, name: "تاهلة" }),
      ]);
    });

    it("should search the cities by name", async () => {
      expect((await service.getCities("tan")).map(city => city.id)).toEqual([14]);
      expect((await service.getCities("تاهله")).map(city => city.id)).toEqual([94]);
      expect(await service.getCities("atlantis")).toEqual([]);
    });

    it("should sort the cities by distance", async () => {
      const cities = await service.getCities(undefined, { latitude: 34, longitude: -4.5 });

      expect(cities.map(city => city.id)).toEqual([94, 14]);
      expect(cities[0]).toHaveProperty("distance", expect.closeTo(9, 0));
    });

    it("should fall back to the previous month when the current one is not published yet", async () => {
      jest.spyOn(Date, "now").mockReturnValue(Date.UTC(2027, 0, 2));

      expect((await service.getCities()).length).toEqual(2);
      expect(getMonth.mock.calls).toEqual([[2027, 1], [2026, 12]]);
    });

    it("should report that no month is published", async () => {
      jest.spyOn(Date, "now").mockReturnValue(Date.UTC(2027, 5, 1));

      await expect(service.getCities()).rejects.toThrow("Prayer times of 2027-06 are not published");
    });

    it("should do with the previous month when the current one cannot be loaded", async () => {
      getMonth.mockImplementation(async (year: number, month: number) => {
        if (month === 12) {
          throw new BadGatewayException();
        }

        return buildMonth(year, month - 1);
      });

      expect((await service.getCities()).length).toEqual(2);

      getMonth.mockRejectedValue(new BadGatewayException());
      await expect(service.getCities()).rejects.toThrow(BadGatewayException);
    });
  });

  describe("getDay", () => {
    it("should get the prayer times of Tangier for the current date by default", async () => {
      const timings = await service.getDay();

      expect(timings.city).toMatchObject({ id: 14, name: "طنجة", names: { fr: "Tanger" } });
      expect(timings.timezone).toEqual("GMT");
      expect(timings.date.gregorian.date).toEqual("2026-12-23");
      expect(timings.date.hijri.date).toEqual("1448-07-13");
      expect(timings.sunrise).toEqual("06:23");
      expect(timings.prayers).toEqual({ fajr: "05:23", dhuhr: "12:23", asr: "15:23", maghrib: "17:23", isha: "19:23" });
    });

    it("should get the prayer times of a city for a target date", async () => {
      const timings = await service.getDay(94, "2026-12-01");

      expect(timings.city.id).toEqual(94);
      expect(timings.date.gregorian.date).toEqual("2026-12-01");
      expect(timings.prayers.fajr).toEqual("06:01");
    });

    it("should follow the identifiers that were replaced", async () => {
      expect((await service.getDay(303)).city).toMatchObject({ id: 94, name: "تاهلة" });
    });

    it("should report a city that does not exist", async () => {
      await expect(service.getDay(999)).rejects.toThrow("City 999 does not exist");
    });

    it("should report a date that is not published", async () => {
      await expect(service.getDay(14, "2027-01-05")).rejects.toThrow("Prayer times of 2027-01 are not published");
    });

    it("should report a day that is not published yet", async () => {
      getMonth.mockResolvedValue(buildMonth(2026, 12, 20));

      await expect(service.getDay(14, "2026-12-23")).rejects.toThrow("Prayer times of 2026-12-23 are not published yet");
    });

    it("should reject a date that does not exist", async () => {
      await expect(service.getDay(14, "2026-12-32")).rejects.toThrow(BadRequestException);
    });

    it("should let other failures through", async () => {
      getMonth.mockRejectedValue(new BadGatewayException());

      await expect(service.getDay()).rejects.toThrow(BadGatewayException);
    });
  });

  describe("getNext", () => {
    it("should get the next prayer of the day", async () => {
      const next = await service.getNext();

      expect(next).toMatchObject({ prayer: "dhuhr", time: "12:23", name: { en: "Dhuhr" }, city: { id: 14 } });
      expect(next.timestamp).toEqual(Date.UTC(2026, 11, 23, 12, 23) / 1000);
      expect(next.secondsLeft).toEqual((60 + 53) * 60);
    });

    it("should move on to the next prayer at the very time of one", async () => {
      jest.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 11, 23, 12, 23));

      expect((await service.getNext()).prayer).toEqual("asr");
    });

    it("should get the Fajr of the following day after the Isha", async () => {
      jest.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 11, 23, 22));

      const next = await service.getNext();

      expect(next).toMatchObject({ prayer: "fajr", time: "05:24" });
      expect(next.date.gregorian.date).toEqual("2026-12-24");
      expect(next.secondsLeft).toEqual((7 * 60 + 24) * 60);
    });

    it("should follow the time zone the times are published in", async () => {
      getMonth.mockResolvedValue({ ...buildMonth(), timezone: "GMT+1" });
      jest.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 11, 23, 11, 30));

      expect(await service.getNext()).toMatchObject({ prayer: "asr", secondsLeft: (2 * 60 + 53) * 60 });
    });

    it("should report that the following month is not published yet", async () => {
      jest.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 11, 31, 22));

      await expect(service.getNext()).rejects.toThrow("Prayer times of 2027-01 are not published");
    });
  });

  describe("time zones", () => {
    it("should go by what is configured when the published one is not an offset", () => {
      expect(service.getOffset("GMT+1")).toEqual(60);
      expect(service.getOffset("Africa/Casablanca")).toEqual(0);

      process.env.API_UTC_OFFSET = "60";
      expect(service.getOffset("Africa/Casablanca")).toEqual(60);
      expect(service.getOffset("GMT")).toEqual(0);
      delete process.env.API_UTC_OFFSET;
    });

    it("should not make a prayer up when the published one makes no sense", async () => {
      getMonth.mockResolvedValue({ ...buildMonth(), timezone: "GMT+48" });

      await expect(service.getNext(14)).rejects.toThrow(new NotFoundException("The next prayer is not published yet"));
    });
  });

  describe("getMonth", () => {
    it("should get the timing table of Tangier for the current month by default", async () => {
      const table = await service.getMonth();

      expect(table.city).toMatchObject({ id: 14, name: "طنجة" });
      expect(table.timezone).toEqual("GMT");
      expect(table.year).toEqual(2026);
      expect(table.month).toEqual({ number: 12, name: { ar: "دجنبر", en: "December", es: "Diciembre", fr: "Décembre" } });
      expect(table.days.length).toEqual(31);
      expect(table.days[0].date.gregorian.date).toEqual("2026-12-01");
      expect(table.days[0].date.hijri.date).toEqual("1448-06-21");
      expect(table.days[30].date.gregorian.date).toEqual("2026-12-31");
      expect(table.days[30].prayers.isha).toEqual("19:31");
      expect(table.days[30].sunrise).toEqual("06:31");
    });

    it("should get the timing table of a city for a target month", async () => {
      getMonth.mockResolvedValue(buildMonth(2026, 11, 30));

      const table = await service.getMonth(94, 2026, 11);

      expect(getMonth).toHaveBeenCalledWith(2026, 11);
      expect(table.city.id).toEqual(94);
      expect(table.month.number).toEqual(11);
      expect(table.days.length).toEqual(30);
    });

    it("should default the year and the month separately", async () => {
      await expect(service.getMonth(14, undefined, 11)).rejects.toThrow("Prayer times of 2026-11 are not published");
      await expect(service.getMonth(14, 2027)).rejects.toThrow("Prayer times of 2027-12 are not published");
    });

    it("should report a city that does not exist", async () => {
      await expect(service.getMonth(999)).rejects.toThrow(NotFoundException);
    });
  });
});

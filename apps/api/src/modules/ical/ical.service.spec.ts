import type { HabousService } from "../habous";
import { HIJRI_MAX_YEAR, Language, MS_PER_DAY } from "@2ndpillar/core";
import { BadGatewayException } from "@nestjs/common";
import ICAL from "ical.js";
import { buildMonth, calendar, NOW } from "../../testing";
import { DateService } from "../date";
import { TimingsService } from "../timings";
import { IcalService } from "./ical.service";



const parse = (content: string) => new ICAL.Component(ICAL.parse(content));
const eventsOf = (content: string) => parse(content).getAllSubcomponents("vevent").map(event => new ICAL.Event(event));

describe("icalService", () => {
  let service: IcalService;
  let getMonth: jest.Mock;

  beforeEach(() => {
    jest.spyOn(Date, "now").mockReturnValue(NOW);

    getMonth = jest.fn(async (year: number, month: number) => {
      if (year === 2026 && month === 12) {
        return buildMonth();
      }

      return null;
    });

    const habousService = { getMonth, getCalendar: async () => calendar } as unknown as HabousService;
    const dateService = new DateService(habousService);

    service = new IcalService(dateService, new TimingsService(dateService, habousService));
  });

  afterEach(() => jest.restoreAllMocks());

  describe("getTimings", () => {
    it("should place every prayer of the month at its time", async () => {
      const events = eventsOf(await service.getTimings({ city: 14, lang: Language.English }));

      expect(events.length).toEqual(31 * 5);
      expect(events.slice(0, 5).map(event => event.summary)).toEqual(["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]);
      expect(events[0].startDate.toJSDate()).toEqual(new Date(Date.UTC(2026, 11, 1, 5, 1)));
      expect(events[0].endDate.toJSDate()).toEqual(new Date(Date.UTC(2026, 11, 1, 5, 16)));
      expect(events[0].location).toEqual("Tangier");
      expect(events[0].description).toEqual("21 Jumada al-Akhirah 1448");
    });

    it("should be named after the city, in the requested language", async () => {
      const arabic = parse(await service.getTimings({ city: 94, lang: Language.Arabic }));
      const french = parse(await service.getTimings({ city: 94, lang: Language.French }));

      expect(arabic.getFirstPropertyValue("x-wr-calname")).toEqual("مواقيت الصلاة · تاهلة");
      expect(french.getFirstPropertyValue("x-wr-calname")).toEqual("Horaires de prière · Tahla");
      expect(french.getFirstPropertyValue("prodid")).toEqual("-//2ndPillar//2ndPillar//FR");
      expect(french.getFirstPropertyValue("x-published-ttl")).toEqual("PT6H");
    });

    it("should name the Friday prayer", async () => {
      const events = eventsOf(await service.getTimings({ lang: Language.English }));
      const fridays = events.filter(event => event.summary === "Jumuah").map(event => event.startDate.day);

      expect(fridays).toEqual([4, 11, 18, 25]);
    });

    it("should follow the time zone the times are published in", async () => {
      getMonth.mockResolvedValueOnce({ ...buildMonth(), timezone: "GMT+1" });

      const [fajr] = eventsOf(await service.getTimings({ lang: Language.English }));

      expect(fajr.startDate.toJSDate()).toEqual(new Date(Date.UTC(2026, 11, 1, 4, 1)));
    });

    it("should only remind of prayers when asked to", async () => {
      const without = await service.getTimings({ lang: Language.English });
      const [fajr, sunrise] = parse(await service.getTimings({ lang: Language.English, alarm: 10, sunrise: true })).getAllSubcomponents("vevent");
      const [now] = parse(await service.getTimings({ lang: Language.English, alarm: 0 })).getAllSubcomponents("vevent");

      expect(without).not.toContain("VALARM");
      expect(String(fajr.getFirstSubcomponent("valarm")?.getFirstPropertyValue("trigger"))).toEqual("-PT10M");
      expect(Number((now.getFirstSubcomponent("valarm")?.getFirstPropertyValue("trigger") as ICAL.Duration).toSeconds())).toBeCloseTo(0);
      expect(sunrise.getFirstPropertyValue("summary")).toEqual("Sunrise");
      expect(sunrise.getFirstSubcomponent("valarm")).toBeNull();
    });

    it("should only include the prayers that are asked for, each with its own reminder", async () => {
      const read = async (options: { prayers: string; alarm?: number; sunrise?: boolean }) =>
        parse(await service.getTimings({ lang: Language.English, ...options })).getAllSubcomponents("vevent").slice(0, 3).map((event) => {
          const trigger = event.getFirstSubcomponent("valarm")?.getFirstPropertyValue("trigger");

          return `${event.getFirstPropertyValue("summary")} ${trigger ? (trigger as ICAL.Duration).toSeconds() / 60 : "-"}`;
        });

      expect(await read({ prayers: "maghrib" })).toEqual(["Maghrib -", "Maghrib -", "Maghrib -"]);
      expect(await read({ prayers: "maghrib,fajr:30" })).toEqual(["Fajr -30", "Maghrib -", "Fajr -30"]);
      expect(await read({ prayers: "fajr:30,maghrib", alarm: 5 })).toEqual(["Fajr -30", "Maghrib -5", "Fajr -30"]);
      expect(await read({ prayers: "asr:0", alarm: 5, sunrise: true })).toEqual(["Sunrise -", "Asr 0", "Sunrise -"]);
    });

    it("should be the same calendar whether the prayers are listed or not", async () => {
      const [all, listed] = await Promise.all([undefined, "fajr,dhuhr,asr,maghrib,isha"].map(async prayers => service.getTimings({ lang: Language.English, alarm: 10, prayers })));

      expect(listed).toEqual(all);
    });

    it("should date the events from the day they take place, for them not to change", async () => {
      const [event] = parse(await service.getTimings({ lang: Language.English })).getAllSubcomponents("vevent");

      expect(String(event.getFirstPropertyValue("dtstamp"))).toEqual("2026-12-01T00:00:00Z");
    });

    it("should result in the same calendar no matter when it is asked for", async () => {
      const first = await service.getTimings({ lang: Language.Arabic });

      jest.spyOn(Date, "now").mockReturnValue(NOW + 5_000_000);

      expect(await service.getTimings({ lang: Language.Arabic })).toEqual(first);
    });

    it("should identify every event", async () => {
      const ids = eventsOf(await service.getTimings({ lang: Language.English, sunrise: true })).map(event => event.uid);

      expect(new Set(ids).size).toEqual(31 * 6);
      expect(ids[0]).toEqual("2026-12-01-fajr-14@2ndpillar");
    });

    it("should include the following month once it is published", async () => {
      getMonth.mockImplementation(async (year: number, month: number) => buildMonth(year, month));

      const events = eventsOf(await service.getTimings({ lang: Language.English }));

      expect(getMonth.mock.calls).toEqual([[2026, 12], [2027, 1]]);
      expect(events.length).toEqual(62 * 5);
      expect(events.at(-1)?.startDate.toJSDate()).toEqual(new Date(Date.UTC(2027, 0, 31, 19, 31)));
    });

    it("should report what does not exist or could not be loaded", async () => {
      await expect(service.getTimings({ city: 999, lang: Language.English })).rejects.toThrow("City 999 does not exist");

      getMonth.mockRejectedValue(new BadGatewayException());
      await expect(service.getTimings({ lang: Language.English })).rejects.toThrow(BadGatewayException);
    });
  });

  describe("getFasting", () => {
    it("should list the days of two years to fast, once each", async () => {
      const events = eventsOf(await service.getFasting(Language.English));
      const ids = events.map(event => event.uid);

      expect(new Set(ids).size).toEqual(ids.length);
      expect(events.length).toBeGreaterThan(200);
      expect(events.every(event => event.startDate.isDate && event.duration.toSeconds() === 86400)).toBe(true);
      expect(new Set(events.map(event => event.summary))).toEqual(new Set(["Fast of Ashura", "Fast of the Day of Arafah", "Fast of the white days", "Monday fast", "Thursday fast"]));
    });

    it("should only move the days that depend on the moon", async () => {
      const components = parse(await service.getFasting(Language.French)).getAllSubcomponents("vevent");

      const read = (id: string) => {
        const event = components.find(event => event.getFirstPropertyValue("uid") === `fasting-${id}@2ndpillar`);

        return ["dtstart", "summary", "description", "status"].map(name => event?.getFirstPropertyValue(name)?.toString());
      };

      expect(read("1448-07-14")).toEqual(["2026-12-24", "Jeûne des jours blancs", "Jeûne du jeudi\n14 rajab 1448", "CONFIRMED"]);
      expect(read("2026-12-24")).toEqual([undefined, undefined, undefined, undefined]);
      expect(read("2026-12-28")).toEqual(["2026-12-28", "Jeûne du lundi", "18 rajab 1448", "CONFIRMED"]);

      const [, , description, status] = read("1449-01-13");

      expect(description).toMatch(/13 mouharram 1449\nDate calculée/);
      expect(status).toEqual("TENTATIVE");
      expect(new Set(components.filter(event => event.getFirstPropertyValue("status") === "TENTATIVE").map(event => event.getFirstPropertyValue("summary"))))
        .toEqual(new Set(["Jeûne d'Achoura", "Jeûne du jour d'Arafat", "Jeûne des jours blancs"]));

      // The day before Eid al-Adha, which is a Thursday the year after.
      expect(read("1448-12-09")).toEqual(["2027-05-15", "Jeûne du jour d'Arafat", expect.stringMatching(/^9 .+ 1448\nDate calculée/), "TENTATIVE"]);
      expect(read("1449-12-09")).toEqual(["2028-05-04", "Jeûne du jour d'Arafat", expect.stringMatching(/^Jeûne du jeudi\n9 .+ 1449\nDate calculée/), "TENTATIVE"]);
      expect(read("2028-05-04")).toEqual([undefined, undefined, undefined, undefined]);
    });
  });

  describe("getEvents", () => {
    it("should list the notable dates of two years as whole days", async () => {
      const events = eventsOf(await service.getEvents(Language.English));
      const eid = events.find(event => event.uid === "1448-eid-al-fitr@2ndpillar");

      expect(events.length).toEqual(20);
      expect(eid?.startDate.isDate).toBe(true);
      expect(eid?.duration.toSeconds()).toEqual(86400);
      expect(eid?.summary).toEqual("Eid al-Fitr");
    });

    it("should stop at the last year that can be calculated", async () => {
      const day = calendar.toEpochDay({ year: HIJRI_MAX_YEAR, month: 1, day: 1 });

      jest.spyOn(Date, "now").mockReturnValue(day * MS_PER_DAY);

      expect(eventsOf(await service.getEvents(Language.English)).length).toEqual(10);
    });

    it("should tell apart the dates that were not announced yet", async () => {
      const components = parse(await service.getEvents(Language.English)).getAllSubcomponents("vevent");
      const find = (id: string) => components.find(event => event.getFirstPropertyValue("uid") === `${id}@2ndpillar`);

      expect(find("1448-isra-miraj")?.getFirstPropertyValue("status")).toEqual("CONFIRMED");
      expect(find("1448-isra-miraj")?.getFirstPropertyValue("dtstart")?.toString()).toEqual("2027-01-06");
      expect(find("1448-isra-miraj")?.getFirstPropertyValue("description")).toEqual("27 Rajab 1448");
      expect(find("1449-ramadan")?.getFirstPropertyValue("status")).toEqual("TENTATIVE");
      expect(find("1449-ramadan")?.getFirstPropertyValue("description")).toContain("Calculated date");
    });
  });
});

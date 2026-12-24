import type { TFeedOptions } from "./feeds";
import { Language } from "@2ndpillar/core";
import { getEventsFeed, getTimingsFeed, toGoogle, toWebcal } from "./feeds";



describe("feeds", () => {
  const api = "https://api.example.com";

  it("should only carry the options that were set", () => {
    expect(getTimingsFeed(api, { city: 14, lang: Language.French, alarm: null, prayers: {}, sunrise: false }))
      .toEqual("https://api.example.com/api/v1/ical/timings.ics?city=14&lang=fr");

    // 0 stands for the time of the prayer.
    expect(getTimingsFeed(api, { city: 1, lang: Language.Arabic, alarm: 0, prayers: {}, sunrise: true }))
      .toEqual("https://api.example.com/api/v1/ical/timings.ics?city=1&lang=ar&alarm=0&sunrise=true");
  });

  it("should only tell the prayers apart when they are not all the same", () => {
    const read = (alarm: number | null, prayers: TFeedOptions["prayers"]) => {
      const { searchParams } = new URL(getTimingsFeed(api, { city: 14, lang: Language.French, alarm, prayers, sunrise: false }));

      return [searchParams.get("alarm"), searchParams.get("prayers")];
    };

    expect(read(10, { fajr: 10, isha: 10 })).toEqual(["10", null]);
    expect(read(10, { dhuhr: false, asr: false, isha: false })).toEqual(["10", "fajr,maghrib"]);
    expect(read(null, { dhuhr: false })).toEqual([null, "fajr,asr,maghrib,isha"]);
    expect(read(10, { fajr: null, dhuhr: null, asr: null, maghrib: null, isha: null })).toEqual([null, null]);
    expect(read(10, { fajr: 30, dhuhr: false, asr: null, isha: 0 })).toEqual([null, "fajr:30,asr,maghrib:10,isha:0"]);
    expect(read(null, { fajr: 30 })).toEqual([null, "fajr:30,dhuhr,asr,maghrib,isha"]);
  });

  it("should not mind a trailing slash", () => {
    expect(getEventsFeed(`${api}/`, Language.English)).toEqual("https://api.example.com/api/v1/ical/events.ics?lang=en");
  });

  it("should open calendar applications", () => {
    const feed = getTimingsFeed(api, { city: 1, lang: Language.English, alarm: 10, prayers: {}, sunrise: false });

    expect(toWebcal(feed)).toEqual("webcal://api.example.com/api/v1/ical/timings.ics?city=1&lang=en&alarm=10");
    expect(new URL(toGoogle(feed)).searchParams.get("cid")).toEqual(toWebcal(feed));

    // As it is on a computer.
    expect(toWebcal(getEventsFeed("http://localhost:5173", Language.English))).toMatch(/^webcal:\/\/localhost:5173\//);
  });
});

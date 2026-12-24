import { Language } from "@2ndpillar/core";
import { getEventsFeed, getTimingsFeed, toGoogle, toWebcal } from "./feeds";



describe("feeds", () => {
  const api = "https://api.example.com";

  it("should only carry the options that were set", () => {
    expect(getTimingsFeed(api, { city: 14, lang: Language.French, alarm: null, sunrise: false }))
      .toEqual("https://api.example.com/api/v1/ical/timings.ics?city=14&lang=fr");

    // 0 stands for the time of the prayer.
    expect(getTimingsFeed(api, { city: 1, lang: Language.Arabic, alarm: 0, sunrise: true }))
      .toEqual("https://api.example.com/api/v1/ical/timings.ics?city=1&lang=ar&alarm=0&sunrise=true");
  });

  it("should not mind a trailing slash", () => {
    expect(getEventsFeed(`${api}/`, Language.English)).toEqual("https://api.example.com/api/v1/ical/events.ics?lang=en");
  });

  it("should open calendar applications", () => {
    const feed = getTimingsFeed(api, { city: 1, lang: Language.English, alarm: 10, sunrise: false });

    expect(toWebcal(feed)).toEqual("webcal://api.example.com/api/v1/ical/timings.ics?city=1&lang=en&alarm=10");
    expect(new URL(toGoogle(feed)).searchParams.get("cid")).toEqual(toWebcal(feed));

    // As it is on a computer.
    expect(toWebcal(getEventsFeed("http://localhost:5173", Language.English))).toMatch(/^webcal:\/\/localhost:5173\//);
  });
});

import { preferences, setPreferences } from "../preferences";
import { click, enter, find, mount, read, settle } from "../testing";
import { Subscribe } from "./subscribe";



describe("subscribe", () => {
  const link = (selector: string) => find<HTMLAnchorElement>(selector).getAttribute("href");

  beforeEach(async () => {
    await mount(() => <Subscribe />);
  });

  it("should link to the calendars of the city", () => {
    const address = "webcal://2ndpillar.example.com/api/v1/ical/timings.ics?city=14&lang=en";

    expect(link("#feed-apple")).toEqual(address);
    expect(link("#feed-google")).toEqual(`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(address)}`);
    expect(link("#events-apple")).toEqual("webcal://2ndpillar.example.com/api/v1/ical/events.ics?lang=en");
    expect(link("#events-google")).toEqual(`https://calendar.google.com/calendar/r?cid=${encodeURIComponent("webcal://2ndpillar.example.com/api/v1/ical/events.ics?lang=en")}`);
  });

  it("should follow the options, and remember them", async () => {
    expect(read("#feed-alarm option")).toEqual(["None", "At the time of the prayer", "5 minutes before", "10 minutes before", "15 minutes before", "30 minutes before"]);

    await enter("#feed-alarm", "10");
    await click("#feed-sunrise");
    expect(link("#feed-apple")).toContain("?city=14&lang=en&alarm=10&sunrise=true");
    expect(preferences()).toMatchObject({ alarm: 10, sunrise: true });

    // Not the same as none.
    await enter("#feed-alarm", "0");
    expect(link("#feed-apple")).toContain("&alarm=0&");

    await enter("#feed-alarm", "");
    await click("#feed-sunrise");
    expect(link("#feed-apple")).toMatch(/\?city=14&lang=en$/);
    expect(preferences()).toMatchObject({ alarm: null, sunrise: false });
  });

  it("should start with what was picked earlier", async () => {
    const reminder = () => find<HTMLSelectElement>("#feed-alarm").value;

    expect(reminder()).toEqual("");
    setPreferences({ alarm: 10, sunrise: true });
    await settle();

    expect(reminder()).toEqual("10");
    expect(find<HTMLInputElement>("#feed-sunrise").checked).toBe(true);
  });

  it("should be in the language of the page, unless another one is picked", async () => {
    setPreferences({ lang: "ary" });
    await settle();
    expect(find<HTMLSelectElement>("#feed-lang").value).toEqual("ar");
    expect(link("#feed-apple")).toContain("&lang=ar");

    await enter("#feed-lang", "fr");
    expect(link("#feed-apple")).toContain("&lang=fr");
    expect(link("#events-apple")).toContain("?lang=fr");
    expect(preferences().lang).toEqual("ary");
  });
});

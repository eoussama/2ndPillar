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
    expect(link("#fasting-apple")).toEqual("webcal://2ndpillar.example.com/api/v1/ical/fasting.ics?lang=en");
    expect(link("#events-google")).toEqual(`https://calendar.google.com/calendar/r?cid=${encodeURIComponent("webcal://2ndpillar.example.com/api/v1/ical/events.ics?lang=en")}`);
  });

  it.each(["events", "fasting"])("should copy the address of the calendar of the %s", async (id) => {
    const writeText = vi.fn().mockResolvedValue(undefined);

    vi.stubGlobal("navigator", { clipboard: { writeText } });
    await click(`#${id}-copy`);

    expect(writeText).toHaveBeenCalledExactlyOnceWith(`https://2ndpillar.example.com/api/v1/ical/${id}.ics?lang=en`);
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

    await enter("#feed-alarm", "null");
    await click("#feed-sunrise");
    expect(link("#feed-apple")).toMatch(/\?city=14&lang=en$/);
    expect(preferences()).toMatchObject({ alarm: null, sunrise: false });
  });

  it("should start with what was picked earlier", async () => {
    const reminder = () => find<HTMLSelectElement>("#feed-alarm").value;

    expect(reminder()).toEqual("null");
    setPreferences({ alarm: 10, sunrise: true });
    await settle();

    expect(reminder()).toEqual("10");
    expect(find<HTMLInputElement>("#feed-sunrise").checked).toBe(true);
  });

  describe("each prayer", () => {
    const params = () => {
      const { searchParams } = new URL(link("#feed-apple") ?? "");

      return [searchParams.get("alarm"), searchParams.get("prayers")];
    };

    it("should go by its own reminder, or be left out", async () => {
      expect(find<HTMLDetailsElement>("#feed-prayers").open).toBe(false);
      expect(read("#feed-prayers label > span")).toEqual(["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]);

      await enter("#feed-alarm", "10");
      expect(find<HTMLSelectElement>("#feed-asr").value).toEqual("10");

      await enter("#feed-fajr", "30");
      await enter("#feed-asr", "false");
      expect(params()).toEqual([null, "fajr:30,dhuhr:10,maghrib:10,isha:10"]);
      expect(preferences()).toMatchObject({ alarm: 10, prayers: { fajr: 30, asr: false } });

      // The same reminder for all of them, but the one that is left out.
      await enter("#feed-alarm", "5");
      expect(params()).toEqual(["5", "fajr,dhuhr,maghrib,isha"]);
      expect(find<HTMLSelectElement>("#feed-fajr").value).toEqual("5");
      expect(find<HTMLSelectElement>("#feed-asr").value).toEqual("false");

      await enter("#feed-asr", "null");
      expect(params()).toEqual([null, "fajr:5,dhuhr:5,asr,maghrib:5,isha:5"]);
    });

    it("should leave at least one of them", async () => {
      const canLeaveOut = (id: string) => !find<HTMLOptionElement>(`#feed-${id} option[value=false]`).disabled;

      for (const id of ["fajr", "dhuhr", "asr"]) {
        await enter(`#feed-${id}`, "false");
      }

      expect(["fajr", "maghrib", "isha"].map(canLeaveOut)).toEqual([true, true, true]);
      await enter("#feed-isha", "false");
      expect(["fajr", "maghrib", "isha"].map(canLeaveOut)).toEqual([true, false, true]);
    });

    it("should be on show when some of them were picked earlier", async () => {
      setPreferences({ prayers: { fajr: 30 } });
      await settle();

      const page = await mount(() => <Subscribe />);

      expect(page.querySelector<HTMLDetailsElement>("#feed-prayers")?.open).toBe(true);
    });
  });

  it("should be in the language of the page, unless another one is picked", async () => {
    setPreferences({ lang: "ary" });
    await settle();
    expect(find<HTMLSelectElement>("#feed-lang").value).toEqual("ar");
    expect(link("#feed-apple")).toContain("&lang=ar");

    await enter("#feed-lang", "fr");
    expect(link("#feed-apple")).toContain("&lang=fr");
    expect(link("#events-apple")).toContain("?lang=fr");
    expect(link("#fasting-apple")).toContain("?lang=fr");
    expect(preferences().lang).toEqual("ary");
  });
});

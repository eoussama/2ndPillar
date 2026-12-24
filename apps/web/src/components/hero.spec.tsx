import { Language } from "@2ndpillar/core";
import { api as client } from "../api";
import { preferences, setPreferences } from "../preferences";
import { createRamadan } from "../state/ramadan";
import { at, click, FakeApi, find, goTo, mountAt, read, settle } from "../testing";
import { Hero } from "./hero";



describe("hero", () => {
  let api: FakeApi;

  const open = async (time: number) => mountAt(time, (today) => {
    const ramadan = createRamadan(() => preferences().city, today);

    return <Hero today={today} ramadan={ramadan} />;
  });

  beforeEach(() => {
    api = new FakeApi().install();
  });

  it("should count down to the next prayer", async () => {
    await open(at(10, 29));
    expect(read("h1")).toEqual(["Prayer times in Tangier"]);
    expect(read("[role=timer]")).toEqual(["Dhuhr in 2 hr 1 min"]);

    await settle(61_000);
    expect(read("[role=timer]")).toEqual(["Dhuhr in 1 hr 59 min"]);
  });

  it("should go by the clock of the API", async () => {
    api.drift = 3_600_000;
    await open(at(10));

    expect(read("[role=timer]")).toEqual(["Dhuhr in 1 hr 30 min"]);
  });

  it("should only fade in again when what it says changes", async () => {
    await open(at(10, 29, 0) + 1_000);

    const written = find("[role=timer] span");

    await settle(58_000);
    expect(find("[role=timer] span")).toBe(written);

    await settle(2_000);
    expect(find("[role=timer] span")).not.toBe(written);
  });

  it("should write the date in both calendars", async () => {
    await open(at(10));

    expect(read(".date > *")).toEqual(["Wednesday 23 December 2026", "13 Rajab 1448"]);
  });

  it("should tell that the next prayer is tomorrow after the last one", async () => {
    await open(at(20));

    expect(read("[role=timer]")).toEqual(["Fajr in 9 hr 50 min"]);
    expect(read(".date > *")).toEqual(["Tomorrow 05:50", "Wednesday 23 December 2026", "13 Rajab 1448"]);
  });

  it("should tell that a date was calculated", async () => {
    await open(at(10, 0, 40));

    expect(read(".date small")).toEqual(["Calculated date, the moon may shift it by a day."]);
  });

  it("should do without the next prayer", async () => {
    api.refuse("timings/next", 404);
    await open(at(20));

    expect(read("[role=timer]")).toEqual([]);
    expect(read(".date > *")).toEqual(["Wednesday 23 December 2026", "13 Rajab 1448"]);
    expect(read(".next")).toEqual([]);
  });

  it("should link to the city, in the language of the page", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);

    vi.stubGlobal("navigator", { clipboard: { writeText } });
    await open(at(10));
    setPreferences({ city: 1, lang: Language.French });
    await settle();
    await click("#share");

    expect(writeText).toHaveBeenCalledWith("https://2ndpillar.example.com/?city=1&lang=fr");
  });

  it("should tell what the link is about to who gets it", async () => {
    const share = vi.fn().mockResolvedValue(undefined);

    vi.stubGlobal("navigator", { share });
    await open(at(10));
    await click("#share");

    expect(share).toHaveBeenCalledExactlyOnceWith({ title: "Prayer times in Tangier", url: "https://2ndpillar.example.com/?city=14&lang=en" });
  });

  it("should tell when the times come from the device", async () => {
    await client.month(14);
    await open(at(10));
    expect(read("#kept")).toEqual([]);

    ["timings", "timings/next"].forEach(path => api.refuse(path));
    await goTo(at(12, 30));
    expect(read("#kept")).toEqual(["No connection: these times were saved on this device."]);
    expect(read(".headline")).toEqual(["Asr in 2 hr 40 min"]);
  });

  describe("during Ramadan", () => {
    // It lasts from Monday, 2027-02-08 to Monday, 2027-03-08, 47 and 75 days after the tests take place.
    const FIRST = 47;

    beforeEach(() => {
      api.months = [[2027, 1], [2027, 2], [2027, 3]];
    });

    it.each([
      ["before the first Fajr", at(3, 50, FIRST), ["Suhoor ends in 2 hr 05:50"]],
      ["once it is the time of the Fajr", at(5, 50, FIRST), ["Iftar in 11 hr 40 min 17:30"]],
      ["until the Maghrib", at(17, 29, FIRST) + 30_000, ["Iftar in 30 sec 17:30"]],
      ["after it", at(17, 30, FIRST), ["Suhoor ends in 12 hr 20 min 05:50"]],
      ["on the evening before it starts", at(20, 0, FIRST - 1), ["Suhoor ends in 9 hr 50 min 05:50"]],
      ["on the day before it starts", at(12, 0, FIRST - 1), []],
      ["on the last day", at(12, 0, FIRST + 28), ["Iftar in 5 hr 30 min 17:30"]],
      ["on the evening before the Eid", at(20, 0, FIRST + 28), []],
      ["on the day of the Eid", at(4, 0, FIRST + 29), []],
    ])("should count down %s", async (_, time, text) => {
      await open(time);

      expect(read("#fast")).toEqual(text);
    });

    it("should not count down on the day of the Eid while what comes after it is loaded", async () => {
      await open(at(20, 0, FIRST + 28));

      const release = api.hold("date/events");

      await goTo(at(4, 0, FIRST + 29));
      expect(read(".date > *")).toContain("Tuesday 9 March 2027");
      expect(read("#fast")).toEqual([]);
      release();
    });

    it("should go by the clock of the API", async () => {
      api.drift = 3_600_000;
      api.timezone = "GMT+1";
      await open(at(12, 0, FIRST));

      expect(read("#fast")).toEqual(["Iftar in 3 hr 30 min 17:30"]);
    });

    it("should do without the time zone", async () => {
      api.timezone = "Africa/Casablanca";
      await open(at(12, 0, FIRST));

      expect(read("#fast")).toEqual(["Iftar in 5 hr 30 min 17:30"]);
    });

    it("should do without the times of the following month", async () => {
      api.months = [[2027, 2]];
      await open(at(20, 0, FIRST + 20));

      expect(read("#fast")).toEqual([]);
    });
  });

  it("should follow the city and the language", async () => {
    await open(at(10));
    setPreferences({ city: 1, lang: Language.French });
    await settle();

    expect(read("h1")).toEqual(["Horaires de prière à Rabat"]);
    expect(read(".date > *")).toEqual(["Mercredi 23 décembre 2026", "13 rajab 1448"]);
  });

  it("should offer to try again when nothing could be loaded", async () => {
    api.refuse("timings");
    await open(at(10));

    expect(read("h1")).toEqual(["Prayer times in …"]);
    expect(read("[role=alert]")).toEqual(["This could not be loaded. Try again"]);
  });
});

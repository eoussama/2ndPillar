import { Language } from "@2ndpillar/core";
import { setPreferences } from "../preferences";
import { at, FakeApi, find, mountAt, read, settle } from "../testing";
import { Hero } from "./hero";



describe("hero", () => {
  let api: FakeApi;

  const open = async (time: number) => mountAt(time, today => <Hero today={today} />);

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

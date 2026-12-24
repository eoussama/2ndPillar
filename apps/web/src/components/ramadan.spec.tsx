import { Language } from "@2ndpillar/core";
import { preferences, setPreferences } from "../preferences";
import { createRamadan } from "../state/ramadan";
import { at, browser, click, enter, FakeApi, find, goTo, mountAt, read, settle } from "../testing";
import { Ramadan } from "./ramadan";



describe("ramadan", () => {
  // It lasts from Monday, 2027-02-08 to Monday, 2027-03-08, 47 and 75 days after the tests take place.
  const FIRST = 47;

  let api: FakeApi;
  let ramadan: ReturnType<typeof createRamadan>;

  const open = async (time: number) => mountAt(time, (today) => {
    ramadan = createRamadan(() => preferences().city, today);

    return <Ramadan ramadan={ramadan} today={today} />;
  });

  beforeEach(() => {
    api = new FakeApi().install();
  });

  it("should tell when it starts, and that its times are not published", async () => {
    await open(at(10));

    expect(read("#ramadan h2")).toEqual(["Ramadan"]);
    expect(read(".summary")).toEqual(["Ramadan 1448 begins on Monday 8 February 2027, in 47 days."]);
    expect(read(".lead small")).toEqual(["Calculated date, the moon may shift it by a day."]);
    expect(read(".note")).toEqual([expect.stringContaining("as soon as they are out")]);
    expect(read("table, button, #ramadan-name")).toEqual([]);

    // Months that are not published are not even asked for.
    expect(api.requests.filter(request => request.startsWith("timings/month?"))).toEqual([]);
  });

  it("should tell when it starts even when the months cannot be listed", async () => {
    api.refuse("timings/months");
    await open(at(10));

    expect(read(".summary")).toEqual(["Ramadan 1448 begins on Monday 8 February 2027, in 47 days."]);
    expect(read(".note")).toHaveLength(1);
  });

  it("should only be there around it", async () => {
    await open(at(10, 0, FIRST - 61));
    expect(read("#ramadan")).toEqual([]);

    await goTo(at(10, 0, FIRST - 60));
    expect(read(".summary")).toEqual(["Ramadan 1448 begins on Monday 8 February 2027, in 60 days."]);

    await goTo(at(10, 0, FIRST + 28));
    expect(read(".summary")).toEqual(["Day 29 of Ramadan 1448."]);

    await goTo(at(10, 0, FIRST + 29));
    expect(read("#ramadan")).toEqual([]);
  });

  it("should tell which day it is", async () => {
    await open(at(10, 0, FIRST - 1));
    expect(read(".summary")).toEqual(["Ramadan 1448 begins on Monday 8 February 2027, tomorrow."]);

    await goTo(at(10, 0, FIRST));
    expect(read(".summary")).toEqual(["Day 1 of Ramadan 1448."]);
    expect(read(".lead small")).toEqual([]);
  });

  it("should not doubt of a date that was announced", async () => {
    api.on("date/events", () => [
      { id: "ramadan", daysLeft: 10, date: { ...api.getTimes(api.today + 10).date, estimated: false } },
      { id: "eid-al-fitr", daysLeft: 40, date: api.getTimes(api.today + 40).date },
    ]);
    await open(at(10));

    expect(read(".summary")).toHaveLength(1);
    expect(read(".lead small")).toEqual([]);
  });

  it("should do without the dates it needs", async () => {
    api.on("date/events", () => []);
    await open(at(10));
    expect(read("#ramadan")).toEqual([]);
    expect([ramadan.data(), ramadan.error()]).toEqual([null, undefined]);
  });

  it("should do without the end of it", async () => {
    api.on("date/events", () => [{ id: "ramadan", daysLeft: 10, date: api.getTimes(api.today + 10).date }]);
    await open(at(10));
    expect(read("#ramadan")).toEqual([]);
    expect([ramadan.data(), ramadan.error()]).toEqual([null, undefined]);
  });

  it("should show the times of the days that are published", async () => {
    api.months = [[2027, 1], [2027, 2]];
    await open(at(10, 0, FIRST + 2));

    expect(read("thead th")).toEqual(["Day", "Date", "FajrSuhoor ends", "Sunrise", "Dhuhr", "Asr", "MaghribIftar", "Isha"]);
    expect(read("tbody tr")).toHaveLength(21);
    expect(read("tbody tr:first-child > *")).toEqual(["1", "Monday Feb 8", "05:50", "07:20", "12:30", "15:10", "17:30", "18:50"]);
    expect(read("tbody tr:last-child > *").slice(0, 2)).toEqual(["21", "Sunday Feb 28"]);
    expect(read("tr.today th")).toEqual(["3"]);
    expect(read("tr:first-child .noted")).toEqual(["FajrSuhoor ends", "MaghribIftar", "05:50", "17:30"]);
    expect(read("#ramadan-table ~ .note, #ramadan .content > .note")).toContain("The ministry publishes the times a month at a time: those after Sunday 28 February 2027 are not out yet.");
    expect(api.requests).toContain("timings/month?city=14&year=2027&month=2");
    expect(api.requests).not.toContain("timings/month?city=14&year=2027&month=1");
  });

  it("should show all of them once they are", async () => {
    api.months = [[2027, 1], [2027, 2], [2027, 3], [2027, 4]];
    await open(at(10, 0, FIRST + 25));

    expect(read("tbody tr")).toHaveLength(29);
    expect(read("tbody tr:last-child > *").slice(0, 2)).toEqual(["29", "Monday Mar 8"]);
    expect(read(".note")).toEqual([expect.stringContaining("Ministry of Habous")]);
    expect(api.requests).not.toContain("timings/month?city=14&year=2027&month=4");
  });

  it("should not ask for the month that starts with the Eid", async () => {
    api.months = [[2026, 12], [2027, 1]];
    api.on("date/events", () => [
      { id: "ramadan", daysLeft: -20, date: api.getTimes(api.today - 20).date },
      { id: "eid-al-fitr", daysLeft: 9, date: api.getTimes(api.today + 9).date },
    ]);
    await open(at(10));

    expect(read("tbody tr:last-child > *").slice(0, 2)).toEqual([expect.any(String), "Thursday Dec 31"]);
    expect(api.requests.filter(request => request.startsWith("timings/month?"))).toEqual(["timings/month?city=14&year=2026&month=12"]);
  });

  it("should follow the city and the language", async () => {
    await open(at(10));
    setPreferences({ city: 1, lang: Language.French });
    await settle();

    expect(read(".summary")).toEqual(["Le Ramadan 1448 commence le lundi 8 février 2027, dans 47 jours."]);
  });

  it("should be printed on its own, in the language that is picked for it", async () => {
    api.months = [[2027, 2], [2027, 3]];
    await open(at(10, 0, FIRST));
    await enter("#ramadan-print-lang", "ar");

    let printed: unknown;

    browser.print.mockImplementation(() => {
      printed = {
        isAlone: find("#ramadan").classList.contains("printing"),
        dir: find("#ramadan-table").parentElement!.dir,
        title: read(".print-only.lead"),
        head: read("thead th").slice(0, 3),
        day: read("tbody tr:first-child td")[0],
      };
    });

    await click("#ramadan-print");
    expect(printed).toEqual({ isAlone: true, dir: "rtl", title: ["رمضان 1448 طنجة"], head: ["اليوم", "التاريخ", "الفجرالإمساك"], day: "الإثنين 8 فبراير" });

    window.dispatchEvent(new Event("afterprint"));
    await settle();
    expect(find("#ramadan").classList.contains("printing")).toBe(false);
    expect(read(".print-only.lead")).toEqual(["Ramadan 1448 Tangier"]);
  });

  it("should do without the times of the day", async () => {
    api.months = [[2027, 2], [2027, 3]];
    api.refuse("timings");
    await open(at(10, 0, FIRST));

    expect(read(".print-only.lead")).toEqual(["Ramadan 1448 Tangier"]);
    expect(read("tr.today")).toEqual([]);
  });
});

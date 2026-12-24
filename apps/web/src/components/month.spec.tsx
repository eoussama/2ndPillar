import { Language } from "@2ndpillar/core";
import { setPreferences } from "../preferences";
import { at, browser, click, enter, FakeApi, find, goTo, mountAt, NOW, read, settle } from "../testing";
import { Month } from "./month";



describe("month", () => {
  let api: FakeApi;

  const open = async (time = NOW) => mountAt(time, today => <Month today={today} />);
  const picked = () => [Number(find<HTMLSelectElement>("#month-pick").value), Number(find<HTMLSelectElement>("#year-pick").value)];
  const offered = () => [read("#month-pick option"), read("#year-pick option").map(Number)];
  const canTurn = () => ["#month-previous", "#month-next"].map(selector => !find<HTMLButtonElement>(selector).disabled);

  beforeEach(() => {
    api = new FakeApi().install();
  });

  it("should show the times of the current month", async () => {
    await open();

    expect(read("#month-table thead th")).toEqual(["Day", "Hijri", "Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"]);
    expect(read("#month-table tbody tr")).toHaveLength(31);
    expect(read("#month-table tbody tr:first-child > *")).toEqual(["Tuesday 1", "21", "05:50", "07:20", "12:30", "15:10", "17:30", "18:50"]);
    expect(read("#month-hijri")).toEqual(["Jumada al-Akhirah 1448 – Rajab 1448"]);
    expect(read("#month-name")).toEqual(["December 2026"]);
    expect(api.requests).toContain("timings/month?city=14");
  });

  it("should tell which day it is, and which ones are Fridays", async () => {
    await open();

    expect(read("tr.today th")).toEqual(["Wednesday 23"]);
    expect(read("[aria-current=date]")).toEqual(["Wednesday 23"]);
    expect(read("tr.friday th")).toEqual(["Friday 4", "Friday 11", "Friday 18", "Friday 25"]);
    expect(read("td.minor")).toEqual(Array.from({ length: 31 }).fill("07:20"));
  });

  it("should turn to the months there are, and no further", async () => {
    await open();
    expect(picked()).toEqual([12, 2026]);
    expect(offered()).toEqual([["October", "November", "December"], [2025, 2026]]);
    expect(canTurn()).toEqual([true, false]);

    await click("#month-previous");
    expect(picked()).toEqual([11, 2026]);
    expect(read("#month-name")).toEqual(["November 2026"]);
    expect(read("#month-table tbody tr")).toHaveLength(30);
    expect(read("tr.today")).toEqual([]);
    expect(api.requests.at(-1)).toEqual("timings/month?city=14&year=2026&month=11");

    await click("#month-next");
    expect(picked()).toEqual([12, 2026]);

    await enter("#month-pick", "10");
    expect(picked()).toEqual([10, 2026]);

    // Over the months that are missing.
    await click("#month-previous");
    expect(picked()).toEqual([11, 2025]);
    expect(offered()[0]).toEqual(["November"]);
    expect(canTurn()).toEqual([false, true]);
  });

  it("should put the current month where it belongs when it is missing", async () => {
    api.months = [[2027, 1], [2027, 2]];

    const release = api.hold("timings/months");

    await open();
    expect(offered()).toEqual([["December"], [2026]]);

    release();
    await settle();
    expect(offered()).toEqual([["December"], [2026, 2027]]);
    expect(canTurn()).toEqual([false, true]);
  });

  it("should go to the same month of another year, or to the closest one it has", async () => {
    api.months = [[2025, 3], [2025, 9], [2025, 12], [2026, 1], [2026, 10], [2026, 12]];
    await open();

    await enter("#year-pick", "2025");
    expect(picked()).toEqual([12, 2025]);

    await enter("#month-pick", "9");
    await enter("#year-pick", "2026");
    expect(picked()).toEqual([10, 2026]);
  });

  it("should tell which month is shown once another one is picked", async () => {
    const told = () => read("#month > .content > [role=status]");

    await open();
    expect(told()).toEqual([""]);

    const release = api.hold("timings/month");

    await click("#month-previous");
    expect(picked()).toEqual([11, 2026]);

    // What is there is still about December.
    expect(find("#month-table").classList.contains("late")).toBe(true);
    expect(read("#month-name")).toEqual(["December 2026"]);
    expect(told()).toEqual([""]);

    release();
    await settle();
    expect(find("#month-table").classList.contains("late")).toBe(false);
    expect(told()).toEqual(["November 2026"]);
  });

  it("should follow the city", async () => {
    await open();
    await click("#month-previous");
    setPreferences({ city: 1 });
    await settle();

    expect(api.requests).toContain("timings/month?city=1&year=2026&month=11");
  });

  it("should move on with the days, and to the months published since", async () => {
    api.months.push([2027, 1]);
    await open(at(23, 0, 8));
    expect(read("tr.today th")).toEqual(["Thursday 31"]);

    api.months.push([2027, 2]);
    await goTo(at(0, 0, 9));
    expect(read("tr.today th")).toEqual(["Friday 1"]);
    expect(read("#month-name")).toEqual(["January 2027"]);
    expect(offered()).toEqual([["January", "February"], [2025, 2026, 2027]]);
  });

  it("should tell that a month is not published", async () => {
    api.months = [[2026, 11]];
    await open();

    expect(read("#month .failure")).toEqual(["The times of this month are not published."]);
    expect(read("#month-name")).toEqual(["December 2026"]);
    expect(read("#month-hijri")).toEqual([""]);

    // The current month is still there to come back to.
    expect(offered()).toEqual([["November", "December"], [2026]]);
  });

  it("should offer every month that may be published when it is not known which ones are", async () => {
    api.refuse("timings/months");
    await open();

    // From 24 months ago to 12 months from now.
    expect(offered()[1]).toEqual([2024, 2025, 2026, 2027]);
    expect(canTurn()).toEqual([true, true]);

    await enter("#year-pick", "2024");
    expect(offered()[0]).toEqual(["December"]);

    await enter("#year-pick", "2027");
    expect(offered()[0]).toHaveLength(12);
    expect(read("#month .failure")).toEqual(["The times of this month are not published."]);
  });

  it("should show the month it is until it is loaded", async () => {
    const release = api.hold("timings/month");

    await open();
    expect(picked()).toEqual([12, 2026]);
    expect(read(".month-head .lead > *")).toEqual(["December 2026", "", ""]);
    expect(find("#month-table").classList.contains("late")).toBe(false);

    release();
    await settle();
    expect(read(".month-head .lead > *").slice(0, 2)).toEqual(["December 2026", "Tangier"]);
    expect(read("#month-table tbody tr")).toHaveLength(31);
  });

  it("should go by the clock of the device when the day is not known, in the time zone of the times", async () => {
    // It would be worked out from the times of the month otherwise.
    api.refuse("timings", 404);
    await open(at(23, 30));
    expect(read("tr.today th")).toEqual(["Wednesday 23"]);

    api.timezone = "GMT+1";
    setPreferences({ city: 1 });
    await settle();
    expect(read("tr.today th")).toEqual(["Thursday 24"]);

    api.timezone = "Africa/Casablanca";
    setPreferences({ city: 58 });
    await settle();
    expect(read("tr.today th")).toEqual(["Wednesday 23"]);
  });

  it("should not mind a month without days", async () => {
    api.on("timings/month", () => ({ city: { names: { en: "Tangier" } }, timezone: "GMT", year: 2026, month: { number: 12 }, days: [] }));
    await open();

    expect(read("#month-hijri")).toEqual([""]);
    expect(read("#month-table tbody tr")).toEqual([]);
  });

  describe("printing", () => {
    it("should print in the language of the page", async () => {
      await open();
      browser.print.mockImplementation(() => {
        expect(read("#month-name")).toEqual(["December 2026"]);
      });

      await click("#month-print");
      expect(browser.print).toHaveBeenCalledTimes(1);
    });

    it("should print in another one, only for as long as it takes", async () => {
      await open();
      await enter("#month-print-lang", "ary");
      expect(read("#month-table thead th")[2]).toEqual("Fajr");

      browser.print.mockImplementation(() => {
        expect(read("#month-table thead th")[2]).toEqual("الفجر");
        expect(find("#month-table").dir).toEqual("rtl");
        expect(find("#month-table").lang).toEqual("ary");
        expect(read("#month-name")).toEqual(["دجنبر 2026"]);
      });

      await click("#month-print");
      expect(browser.print).toHaveBeenCalledTimes(1);
      expect(read("#month-table thead th")[2]).toEqual("الفجر");

      dispatchEvent(new Event("afterprint"));
      await settle();
      expect(read("#month-table thead th")[2]).toEqual("Fajr");
      expect(find("#month-table").dir).toEqual("ltr");
    });

    it("should follow the language of the page until another one is picked", async () => {
      await open();
      setPreferences({ lang: Language.French });
      await settle();
      expect(find<HTMLSelectElement>("#month-print-lang").value).toEqual("fr");
    });
  });
});

import type { TEvent, TQibla, TTimingTable } from "@2ndpillar/core";
import { toMonthIndex } from "@2ndpillar/core";
import { keepEvents, keepQibla, keepTable, recallDay, recallEvents, recallMonths, recallQibla, recallTable } from "./kept";
import { at, FakeApi, NOW } from "./testing";



describe("kept", () => {
  let api: FakeApi;

  const load = async <T>(path: string): Promise<T> => (await (await api.answer(new URL(`https://2ndpillar.example.com/api/v1/${path}`))).json()).result;
  const loadTable = async (month: number, city = 14, year = 2026) => load<TTimingTable>(`timings/month?city=${city}&year=${year}&month=${month}`);
  const names = (city = 14) => recallMonths(city)?.map(({ year, month }) => `${year}-${month.number}`);

  beforeEach(() => {
    api = new FakeApi();
    api.months = Array.from({ length: 24 }, (_, index) => [2026 + Math.floor(index / 12), index % 12 + 1]);
  });

  it("should have nothing to start with", () => {
    expect([recallTable(14), recallMonths(14), recallDay(14, NOW), recallEvents(), recallQibla(14)]).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });

  it("should recall the months of each city, and none of another one", async () => {
    const [december, january, rabat] = [await loadTable(12), await loadTable(1, 14, 2027), await loadTable(12, 1)];

    [january, december, rabat].forEach(keepTable);

    expect(recallTable(14)).toEqual(december);
    expect(recallTable(14, toMonthIndex(2027, 1))).toEqual(january);
    expect(recallTable(1)).toEqual(rabat);
    expect(recallTable(1, toMonthIndex(2027, 1))).toBeUndefined();
    expect([14, 1, 58].map(names)).toEqual([["2026-12", "2027-1"], ["2026-12"], undefined]);
  });

  it("should only keep the latest version of a month", async () => {
    const table = await loadTable(12);

    keepTable({ ...table, timezone: "GMT+1" });
    keepTable(table);

    expect(recallTable(14)?.timezone).toEqual("GMT");
  });

  it("should not lose the other months to the versions of a single one", async () => {
    const january = await loadTable(1, 14, 2027);

    keepTable(await loadTable(12));
    Array.from({ length: 6 }, () => keepTable(january));

    expect(names()).toEqual(["2026-12", "2027-1"]);
  });

  it("should not keep what is long over, nor more than what is of use", async () => {
    keepTable(await loadTable(10));
    expect(names()).toBeUndefined();

    keepTable(await loadTable(11));
    expect(names()).toEqual(["2026-11"]);

    for (const month of [1, 2, 3, 4, 5, 6]) {
      keepTable(await loadTable(month, 14, 2027));
    }

    expect(names()).toEqual(["2027-1", "2027-2", "2027-3", "2027-4", "2027-5", "2027-6"]);

    vi.setSystemTime(at(10, 0, 90));
    keepTable(await loadTable(3, 14, 2027));
    expect(names()).toEqual(["2027-2", "2027-3", "2027-4", "2027-5", "2027-6"]);
  });

  describe("the times of the day", () => {
    const recall = (time: number) => {
      const { day, next } = recallDay(14, time)!;

      return [day.date.gregorian.date, day.city.names.en, next?.prayer, next?.date.gregorian.date, next?.secondsLeft];
    };

    it("should be worked out from the ones of the month, along with the next prayer", async () => {
      keepTable(await loadTable(12, 1));
      keepTable(await loadTable(12));

      expect(recall(NOW)).toEqual(["2026-12-23", "Tangier", "dhuhr", "2026-12-23", 7_200]);
      expect(recall(at(23, 0))).toEqual(["2026-12-23", "Tangier", "fajr", "2026-12-24", 24_600]);
      expect(recallDay(58, NOW)).toBeUndefined();
    });

    it("should go on with the ones of the following month", async () => {
      keepTable(await loadTable(12));
      expect(recall(at(23, 0, 8))).toEqual(["2026-12-31", "Tangier", undefined, undefined, undefined]);
      expect(recallDay(14, at(1, 0, 9))).toBeUndefined();

      keepTable(await loadTable(1, 14, 2027));
      expect(recall(at(23, 0, 8))).toEqual(["2026-12-31", "Tangier", "fajr", "2027-01-01", 24_600]);
      expect(recall(at(1, 0, 9))).toEqual(["2027-01-01", "Tangier", "fajr", "2027-01-01", 17_400]);
    });

    it("should be in the time zone of the month", async () => {
      keepTable({ ...await loadTable(12), timezone: "GMT+1" });
      expect(recall(at(23, 0))).toEqual(["2026-12-24", "Tangier", "fajr", "2026-12-24", 21_000]);

      keepTable({ ...await loadTable(12), timezone: "Africa/Casablanca" });
      expect(recall(NOW)[4]).toEqual(7_200);
    });
  });

  it("should recall the notable dates, and how far they are by now", async () => {
    const [current, following] = [await load<TEvent[]>("date/events?year=1448"), await load<TEvent[]>("date/events?year=1449")];
    const ramadan = (events?: TEvent[]) => events?.find(({ id }) => id === "ramadan")?.daysLeft;

    keepEvents(following);
    keepEvents(current);
    expect(recallEvents()).toEqual(current);
    expect(recallEvents(1449)).toEqual(following);
    expect(recallEvents(1450)).toBeUndefined();

    vi.setSystemTime(at(10, 0, 10));
    expect(ramadan(recallEvents())).toEqual(ramadan(current)! - 10);

    // The year goes on until its last one is over, whichever was kept last.
    keepEvents(following);
    expect(recallEvents()![0].date.hijri.year).toEqual(1448);
    vi.setSystemTime(at(10, 0, current.at(-1)!.daysLeft));
    expect(recallEvents()!.at(-1)!.daysLeft).toEqual(0);

    vi.setSystemTime(at(10, 0, current.at(-1)!.daysLeft + 1));
    expect(recallEvents()![0].date.hijri.year).toEqual(1449);

    vi.setSystemTime(at(10, 0, 1_000));
    expect(recallEvents()).toBeUndefined();
  });

  it("should not keep the notable dates of nothing", () => {
    keepEvents([]);

    expect(recallEvents()).toBeUndefined();
  });

  it("should recall the Qibla", async () => {
    const qibla = await load<TQibla>("qibla?city=14");

    keepQibla(await load("qibla?city=1"));
    keepQibla(qibla);

    expect(recallQibla(14)).toEqual(qibla);
    expect(recallQibla(58)).toBeUndefined();

    // The one of a position is about no city.
    keepQibla({ ...qibla, city: null });
    expect(recallQibla(14)).toEqual(qibla);
  });

  it.each(["{", "null", "[]", "1"])("should not trip over %s", async (stored) => {
    localStorage.setItem("2ndpillar:kept", stored);
    expect(recallTable(14)).toBeUndefined();

    keepTable(await loadTable(12));
    expect(recallTable(14)).toBeDefined();
  });

  it("should do without the storage when the browser blocks it", async () => {
    const table = await loadTable(12);

    vi.stubGlobal("localStorage", {
      getItem: () => { throw new DOMException("Denied", "SecurityError"); },
      setItem: () => { throw new DOMException("Full", "QuotaExceededError"); },
    });

    keepTable(table);
    expect(recallTable(14)).toBeUndefined();
  });
});

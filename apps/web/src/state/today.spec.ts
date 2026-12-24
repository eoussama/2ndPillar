import { createSignal } from "solid-js";
import { api as client } from "../api";
import { at, FakeApi, goTo, NOW, own, settle } from "../testing";
import { startClock } from "./clock";
import { createToday } from "./today";



describe("today", () => {
  let api: FakeApi;

  beforeEach(() => {
    api = new FakeApi().install();

    return startClock();
  });

  const load = async () => {
    const [city, setCity] = createSignal(14);
    const today = own(() => createToday(city));

    await settle();

    return { ...today, setCity, state: () => [today.data()?.day.date.gregorian.date, today.data()?.next?.prayer, today.days()] };
  };

  it("should load the times of the day and the next prayer", async () => {
    const { data, days } = await load();

    expect(data()).toMatchObject({ city: 14, day: { city: { id: 14 } }, next: { prayer: "dhuhr" }, deadlines: { drift: 0, reload: at(12, 30) } });
    expect(days()).toEqual(0);
    expect(api.requests).toEqual(["timings?city=14", "timings/next?city=14"]);
  });

  it("should wait for as long as it takes to load them the first time", async () => {
    const answer = api.hold("timings");
    const { data } = await load();

    await settle(120_000);
    expect(api.requests).toEqual(["timings?city=14", "timings/next?city=14"]);

    answer();
    await settle();
    expect(data()?.city).toEqual(14);
  });

  it("should follow the city", async () => {
    const { data, setCity } = await load();

    setCity(1);
    await settle();

    expect(data()?.day.city.names.en).toEqual("Rabat");
  });

  it("should load the next prayer once it is time, and not before", async () => {
    const { state } = await load();

    await goTo(at(12, 29));
    expect(api.requests).toHaveLength(2);

    await goTo(at(12, 30));
    expect(state()).toEqual(["2026-12-23", "asr", 0]);
    expect(api.requests).toHaveLength(4);
  });

  it("should not load them again for as long as they are being loaded", async () => {
    await load();

    const answer = api.hold("timings");

    await goTo(at(12, 30));
    await settle(5_000);
    expect(api.requests).toHaveLength(4);

    answer();
    await settle();
  });

  it("should move on to the next day, and count it", async () => {
    vi.setSystemTime(at(23, 0));

    const { state } = await load();

    expect(state()).toEqual(["2026-12-23", "fajr", 0]);

    await goTo(at(0, 0, 1));
    expect(state()).toEqual(["2026-12-24", "fajr", 1]);
  });

  it("should do without the next prayer", async () => {
    const restore = api.refuse("timings/next", 404);
    const { state } = await load();

    expect(state()).toEqual(["2026-12-23", undefined, 0]);

    restore();
    await goTo(NOW + 60_000);
    expect(state()).toEqual(["2026-12-23", "dhuhr", 0]);
  });

  it("should still go by the clock of the API once the next prayer is not known anymore", async () => {
    api.drift = 3_600_000;

    const { data } = await load();

    expect(data()?.deadlines.drift).toEqual(3_600_000);

    api.refuse("timings/next");
    await goTo(at(11, 30));
    expect(data()).toMatchObject({ next: null, deadlines: { drift: 3_600_000 } });
  });

  it("should keep the times for as long as they are right, trying again every minute", async () => {
    const { state, error } = await load();
    const restore = api.refuse("timings");

    await goTo(at(12, 30));
    expect(state()).toEqual(["2026-12-23", undefined, 0]);
    expect(error()).toBeUndefined();

    const { length } = api.requests;

    await goTo(at(12, 30) + 59_000);
    expect(api.requests).toHaveLength(length);

    restore();
    await goTo(at(12, 31));
    expect(state()).toEqual(["2026-12-23", "asr", 0]);
  });

  describe("once the times of the month are on the device", () => {
    beforeEach(async () => {
      api.months.push([2027, 1]);
      await client.month(14);
      await client.month(14, { year: 2027, month: 1 });
    });

    const cut = () => {
      const restore = ["timings", "timings/next"].map(path => api.refuse(path));

      return () => restore.forEach(run => run());
    };

    it("should go by them when the API is out of reach", async () => {
      cut();

      const { data, error, state } = await load();

      expect(state()).toEqual(["2026-12-23", "dhuhr", 0]);
      expect(data()).toMatchObject({ city: 14, isKept: true, next: { timestamp: at(12, 30) / 1_000 }, deadlines: { drift: 0 } });
      expect(error()).toBeUndefined();

      await goTo(at(12, 30));
      expect(state()).toEqual(["2026-12-23", "asr", 0]);

      // Even on the days that follow, and in another month.
      await goTo(at(10, 0, 20));
      expect(state()).toEqual(["2027-01-12", "dhuhr", 1]);
    });

    it("should still go by the clock of the API", async () => {
      api.drift = 3_600_000;

      const { data } = await load();

      cut();

      for (let minute = 0; minute < 5; minute++) {
        await goTo(at(11, 30 + minute) + 400);
      }

      expect(data()).toMatchObject({ isKept: true, next: { prayer: "asr" }, deadlines: { drift: 3_600_000 } });
    });

    it("should try again every minute, and as soon as the connection is back", async () => {
      const restore = cut();
      const { data } = await load();
      const { length } = api.requests;

      await goTo(NOW + 59_000);
      expect(api.requests).toHaveLength(length);

      await goTo(NOW + 60_000);
      expect(api.requests).toHaveLength(length + 2);
      expect(data()?.isKept).toBe(true);

      restore();
      dispatchEvent(new Event("online"));
      await settle();
      expect(data()?.isKept).toBeUndefined();
      expect(api.requests).toHaveLength(length + 4);

      // There is nothing to replace anymore.
      dispatchEvent(new Event("online"));
      await settle();
      expect(api.requests).toHaveLength(length + 4);
    });

    it("should go by them for the next prayer alone as well", async () => {
      api.refuse("timings/next");

      const { data, state } = await load();

      expect(state()).toEqual(["2026-12-23", "dhuhr", 0]);
      expect(data()?.isKept).toBe(true);
    });

    it("should not go by them when the API has no such city", async () => {
      api.refuse("timings", 404);

      const { data, error } = await load();

      expect(data()).toBeUndefined();
      expect(error()).toMatchObject({ status: 404 });
    });
  });

  it("should tell when there is nothing right to show, trying again every minute", async () => {
    const restore = api.refuse("timings", 502);
    const { state, error } = await load();

    expect(state()).toEqual([undefined, undefined, 0]);
    expect(error()).toMatchObject({ status: 502 });

    restore();
    await goTo(NOW + 59_000);
    expect(error()).toBeDefined();

    await goTo(NOW + 60_000);
    expect(state()).toEqual(["2026-12-23", "dhuhr", 0]);
    expect(error()).toBeUndefined();
  });

  it("should load them again when told to", async () => {
    const restore = api.refuse("timings");
    const { state, retry } = await load();

    restore();
    retry();
    await settle();

    expect(state()).toEqual(["2026-12-23", "dhuhr", 0]);
  });
});

import type { TToday } from "./deadlines";
import { getDeadlines, getMinutesSince, getNextId, getTimeLeft, keep, RETRY_DELAY } from "./deadlines";



describe("deadlines", () => {
  // 2026-12-23, at 17:14 in Morocco.
  const midnight = Date.UTC(2026, 11, 23) / 1_000;
  const now = Date.UTC(2026, 11, 23, 17, 14);
  const day = { date: { timestamp: midnight }, timezone: "GMT+0" } as TToday["day"];
  const next = { timestamp: midnight + 17.5 * 3_600, secondsLeft: 960 } as NonNullable<TToday["next"]>;

  it("should load the times again at the next prayer", () => {
    expect(getDeadlines(day, next, now).reload).toEqual(now + 960_000);
  });

  it("should tell how long is left until a prayer, whatever the clock of the device", () => {
    for (const off of [0, -3_600_000, 86_400_000]) {
      const today = { deadlines: getDeadlines(day, next, now + off) };

      expect([0, 1_500, 961_000].map(later => getTimeLeft(today, now + off + later, next))).toEqual([960, 958.5, -1]);
    }
  });

  it("should load them again at midnight when it comes first, whatever the clock of the device", () => {
    const tomorrow = { timestamp: midnight + 30 * 3_600, secondsLeft: 7 * 3_600 };

    for (const off of [0, -3_600_000, 86_400_000]) {
      expect(getDeadlines(day, tomorrow, now + off).reload).toEqual(now + off + 3_600_000);
    }
  });

  it("should follow the time zone of the times", () => {
    const at = (timezone: string) => getDeadlines({ ...day, timezone }, null, now).day;

    expect(at("GMT")).toEqual((midnight + 86_400) * 1_000);
    expect(at("GMT+1")).toEqual((midnight + 86_400 - 3_600) * 1_000);
    expect(at("Africa/Casablanca")).toEqual(at("GMT"));
  });

  it("should tell how far off the clock of the device is", () => {
    for (const off of [0, -3_600_000, 86_400_000]) {
      expect(getDeadlines(day, next, now + off).drift).toEqual(0 - off);
    }

    expect(getDeadlines(day, null, now).drift).toEqual(0);
  });

  it("should go by what was known of the clock when the next prayer is not published", () => {
    const late = now - 3_600_000;

    expect(getDeadlines(day, null, late, 3_600_000)).toMatchObject({ drift: 3_600_000, day: (midnight + 86_400) * 1_000 - 3_600_000 });
    expect(getDeadlines(day, next, late, 0).drift).toEqual(3_600_000);
  });

  it("should try again soon when the next prayer is not known", () => {
    expect(getDeadlines(day, null, now)).toMatchObject({ reload: now + RETRY_DELAY });
  });

  it("should not load a day that is already over in a loop", () => {
    const late = { timestamp: midnight + 90_000, secondsLeft: 0 };

    expect(getDeadlines(day, late, now).day).toEqual(now + 60_000);
  });

  it("should keep the times of the same city until the day is over", () => {
    const last: TToday = { city: 14, day, next, deadlines: getDeadlines(day, next, now) };

    expect(keep(last, 14, now + 1_000)).toMatchObject({ next, deadlines: { reload: now + 1_000 + RETRY_DELAY } });
    expect(keep(last, 14, now + 960_000)).toMatchObject({ day, next: null });
    expect(keep(last, 14, last.deadlines.day)).toBeUndefined();
    expect(keep(last, 1, now)).toBeUndefined();
    expect(keep(undefined, 14, now)).toBeUndefined();
  });

  it("should tell how long ago a time was, whatever the clock of the device", () => {
    const today: TToday = { city: 14, day, next, deadlines: getDeadlines(day, next, now - 3_600_000) };
    const since = (time: string) => getMinutesSince(today, now - 3_600_000, time);

    expect([since("17:14"), since("17:15"), since("05:50")]).toEqual([0, -1, 684]);
    expect(getMinutesSince(today, now - 3_600_000 + 59_999, "17:14")).toEqual(0);
  });

  it("should only find the next prayer in the day it is on", () => {
    const at = (timestamp: number) => getNextId({ day, next: { ...next, prayer: "fajr", date: { timestamp } } as TToday["next"] });

    expect(at(midnight)).toEqual("fajr");
    expect(at(midnight + 86_400)).toBeUndefined();
    expect(getNextId({ day, next: null })).toBeUndefined();
  });

  it("should still know how far off the clock is once the next prayer went by", () => {
    const late = now - 3_600_000;
    const last: TToday = { city: 14, day, next, deadlines: getDeadlines(day, next, late) };

    expect(keep(last, 14, late + 960_000)).toMatchObject({ next: null, deadlines: { drift: 3_600_000 } });
  });
});

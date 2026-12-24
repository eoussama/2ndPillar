import { Language } from "@2ndpillar/core";
import { setPreferences } from "../preferences";
import { at, browser, FakeApi, find, goTo, mountAt, read, settle } from "../testing";
import { Day } from "./day";



describe("day", () => {
  let api: FakeApi;

  const open = async (time: number) => mountAt(time, today => <>{today.data() && <Day today={today.data()!} />}</>);

  // Where the time is, from the left of the page and from its top.
  const place = () => ["--at", "--y"].map(name => Number(find("#now").style.getPropertyValue(name)));
  const isUp = () => [find(".day").classList.contains("up"), document.querySelector(".sun") !== null, document.querySelector(".moon") === null];

  // The last point of the path the sun already went along.
  const gone = () => find(".gone").getAttribute("d")!.split("L").at(-1)!.split(" ").map(Number);

  beforeEach(() => {
    api = new FakeApi().install();
  });

  it("should list the times of the day, and tell which ones passed", async () => {
    await open(at(13));

    expect(read(".times li")).toEqual(["Fajr 05:50", "Sunrise 07:20", "Dhuhr 12:30", "Asr 15:10", "Maghrib 17:30", "Isha 18:50"]);
    expect(read(".passed span")).toEqual(["Fajr", "Sunrise", "Dhuhr"]);
    expect(read(".next span")).toEqual(["Asr"]);
    expect(find(".next .star")).toBeDefined();
    expect(find(".dhuhr").style.getPropertyValue("--at")).toEqual(String(12.5 / 24));
  });

  it("should not take the first prayer of the next day for one of this day", async () => {
    await open(at(20));

    expect(read(".next")).toEqual([]);
    expect(read(".passed")).toHaveLength(6);
  });

  it("should place the time on the path, the sun being up", async () => {
    await open(at(12, 25));

    // The middle of the day, where the path is at its highest.
    const [x, y] = place();

    expect(x).toBeCloseTo((12 + 25 / 60) / 24, 6);
    expect(y).toBeCloseTo(0.062, 4);
    expect(gone()).toEqual([expect.closeTo(x * 1_000, 0), expect.closeTo(62, 0)]);
    expect(isUp()).toEqual([true, true, true]);
    expect(read("#now time")).toEqual(["12:25:00"]);
  });

  it("should draw the path of the sun, and the light under it up to where it is", async () => {
    const points = (selector: string) =>
      [...find(selector).getAttribute("d")!.matchAll(/([ML])([\d.]+) ([\d.]+)/g)].map(([, command, x, y]) => ({ command, x: Number(x), y: Number(y) }));
    const ends = (selector: string) => [points(selector)[0].x, points(selector).at(-1)!.x];
    const [sunrise, sunset] = [(7 + 20 / 60) / 24 * 1_000, 17.5 / 24 * 1_000].map(x => expect.closeTo(x, 0));

    await open(at(13));

    // Every 7.5 minutes from midnight to midnight, in a single stroke.
    expect(points(".ahead")).toHaveLength(24 * 8 + 1);
    expect(points(".ahead").map(({ command }) => command).join("")).toMatch(/^ML+$/);
    expect(ends(".ahead")).toEqual([0, 1_000]);
    expect(Math.min(...points(".ahead").map(({ y }) => y))).toBeCloseTo(62, 0);
    expect(find(".horizon").getAttribute("d")).toEqual("M0 212H1000");

    expect(ends(".light:not(.lit)")).toEqual([sunrise, sunset]);
    expect(ends(".lit")).toEqual([sunrise, expect.closeTo(13 / 24 * 1_000, 0)]);
    expect(find(".lit").getAttribute("d")).toMatch(/V212Z$/);

    await goTo(at(6));
    expect(ends(".lit")).toEqual([sunrise, sunrise]);

    await goTo(at(20));
    expect(ends(".lit")).toEqual([sunrise, sunset]);
  });

  it("should have stars around it, and one for the next prayer only", async () => {
    await open(at(13));

    expect(find(".sky").getAttribute("viewBox")).toEqual("0 0 1000 330");
    expect(document.querySelectorAll(".stars path")).toHaveLength(10);
    expect(find(".stars path").getAttribute("transform")).toEqual("translate(28 116) scale(5)");
    expect([".times .star", ".times .dot"].map(selector => document.querySelectorAll(selector).length)).toEqual([1, 5]);

    // Almost at the top of the path.
    expect(Number(find(".dhuhr").style.getPropertyValue("--y"))).toBeCloseTo(0.062, 3);
  });

  it("should place it under the horizon at night, with the moon", async () => {
    await open(at(22));

    expect(place()[1]).toBeGreaterThan(0.212);
    expect(isUp()).toEqual([false, false, false]);
  });

  it("should follow every second", async () => {
    await open(at(7, 19) + 58_000);
    expect(read("#now time")).toEqual(["07:19:58"]);
    expect(isUp()[0]).toBe(false);

    await settle(2_000);
    expect(read("#now time")).toEqual(["07:20:00"]);
    expect(isUp()[0]).toBe(true);
  });

  it("should tell the time of the city, whatever the clock of the device", async () => {
    api.drift = 3_600_000;
    await open(at(9));
    expect(read("#now time")).toEqual(["10:00:00"]);
  });

  it("should follow the time zone of the city", async () => {
    api.timezone = "GMT+1";
    await open(at(9));
    expect(read("#now time")).toEqual(["10:00:00"]);

    api.timezone = "Africa/Casablanca";
    setPreferences({ city: 1 });
    await settle();
    expect(read("#now time")).toEqual(["09:00:00"]);
  });

  describe("where the time is written", () => {
    const size = (width: number, height: number) => ({ width, height });

    /**
     * @description
     * Lays the page out: 1,000 pixels wide, the label being 100 × 30.
     *
     * @param names Where the prayers are.
     */
    const lay = (names = { left: -500, top: -500, ...size(0, 0) }) => {
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
        return (this.classList.contains("day") ? { left: 20, top: 10, ...size(1_000, 330) } : names) as DOMRect;
      });
      vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
      vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(30);
    };

    const written = () => find(".now-time").style.translate;

    it("should be under the sun by day, and over the moon at night", async () => {
      lay();
      await open(at(12, 25));
      expect(written()).toEqual("-50px 26px");
    });

    it("should be over the moon at night", async () => {
      lay();
      await open(at(1));
      expect(written()).toMatch(/px -56px$/);
    });

    it("should move out of the way of a prayer", async () => {
      // Right under the sun, which is at 517 × 62.
      lay({ left: 20 + 440, top: 10 + 80, ...size(160, 40) });
      await open(at(12, 25));
      expect(written()).not.toEqual("-50px 26px");
    });

    it("should only move for what it would cover", async () => {
      // It goes down to 118, and leaves 4 of them around the prayers.
      lay({ left: 20 + 440, top: 10 + 121, ...size(160, 40) });
      await open(at(12, 25));
      expect(written()).not.toEqual("-50px 26px");
    });

    it.each([8, 9, 10, 15, 16, 17])("should not be over the path at %i", async (hour) => {
      lay();
      await open(at(hour));

      const [x, y] = place().map(part => part * 1_000);
      const [left, top] = written().split(" ").map(Number.parseFloat);
      const covered = [...find(".ahead").getAttribute("d")!.matchAll(/[ML]([\d.]+) ([\d.]+)/g)]
        .map(([, x, y]) => [Number(x), Number(y)])
        .filter(([pathX, pathY]) => pathX > x + left && pathX < x + left + 100 && pathY > y + top && pathY < y + top + 30);

      expect(covered).toEqual([]);
    });

    it("should be the other way around from right to left", async () => {
      setPreferences({ lang: Language.Arabic });

      // Under the sun when the path is drawn from the right, next to it otherwise.
      lay({ left: 20 + 440, top: 10 + 80, ...size(20, 40) });
      await open(at(12, 25));
      expect(written()).not.toEqual("-50px 26px");

      setPreferences({ lang: Language.English });
      await settle();
      expect(written()).toEqual("-50px 26px");

      // On the slope, whose other side is the free one.
      await goTo(at(9));

      const left = Number.parseFloat(written());

      setPreferences({ lang: Language.Arabic });
      await settle();
      expect(Math.sign(Number.parseFloat(written()) + 50)).toEqual(-Math.sign(left + 50));
    });

    it("should be found again once the size of the page changes", async () => {
      await open(at(12, 25));

      const before = written();

      expect(browser.isMeasured(find(".day"))).toBe(true);
      expect(browser.isMeasured(find(".now-time"))).toBe(true);
      lay();
      browser.resize();
      await settle();

      expect(written()).not.toEqual(before);
      expect(written()).toEqual("-50px 26px");
    });
  });

  describe("as the page opens", () => {
    const isSettled = () => find("#now").classList.contains("settled");

    it("should already be there for the visitors who asked for less motion", async () => {
      await open(at(12));

      expect(place()[0]).toEqual(0.5);
      expect(isSettled()).toBe(true);
    });

    it("should come from the beginning of the day, slowly at first and at the end", async () => {
      browser.isStill = false;
      await open(at(12));
      expect(place()[0]).toBeLessThan(0.001);
      expect(isSettled()).toBe(false);

      const steps = [];

      for (let step = 0; step < 4; step++) {
        await settle(500);
        steps.push(place()[0]);
      }

      // Halfway there in the middle of it, and as slow at the end as at the beginning.
      expect(steps[0]).toBeCloseTo(0.5 / 16, 1.5);
      expect(steps[1]).toBeCloseTo(0.25, 1);
      expect(steps[2]).toBeCloseTo(0.5 - 0.5 / 16, 1.5);

      await settle(100);
      expect(place()[0]).toBeCloseTo(0.5, 3);
      expect(isSettled()).toBe(true);

      // It is then left alone.
      const request = vi.spyOn(globalThis, "requestAnimationFrame");

      await settle(500);
      expect(request).not.toHaveBeenCalled();
    });

    it("should stop once it leaves the page", async () => {
      browser.isStill = false;

      const cancel = vi.spyOn(globalThis, "cancelAnimationFrame");

      await open(at(12));

      const day = find(".day");

      expect(browser.isMeasured(day)).toBe(true);
      api.refuse("timings");
      setPreferences({ city: 1 });
      await settle();

      expect(document.querySelector(".day")).toBeNull();
      expect(cancel).toHaveBeenCalled();
      expect(browser.isMeasured(day)).toBe(false);
    });
  });
});

import type { DatabaseSync } from "node:sqlite";
import { setTimeout as sleep } from "node:timers/promises";

import { MS_PER_DAY } from "@2ndpillar/core";

import { BadGatewayException, Logger } from "@nestjs/common";
import { anchors, buildHijriSource, buildMonth, buildMonthSource, MemoryCacheService, NOW } from "../../testing";
import { CacheService } from "../cache";
import { HistoryService } from "../history";
import { HabousService } from "./habous.service";



const ok = (content: string) => async () => new Response(content);
const status = (code: number) => async () => new Response("", { status: code });
const down = async () => Promise.reject(new TypeError("fetch failed"));

describe("habousService", () => {
  let service: HabousService;
  let cache: MemoryCacheService;
  let history: HistoryService;
  let get: jest.SpyInstance;
  let now: jest.SpyInstance;

  const create = () => new HabousService(cache as unknown as CacheService, history);

  // A slow website is not worth slowing the tests down for.
  const losePatience = (failure = 10) => jest.replaceProperty(HabousService as unknown as { PATIENCE: object }, "PATIENCE", { value: 10, failure });

  beforeEach(() => {
    delete process.env.HABOUS_URL;
    delete process.env.HABOUS_TIMEOUT;
    process.env.HISTORY_PATH = ":memory:";

    cache = new MemoryCacheService();
    history = new HistoryService();
    history.onModuleInit();
    service = create();
    get = jest.spyOn(globalThis, "fetch");
    now = jest.spyOn(Date, "now").mockReturnValue(NOW);
    jest.spyOn(Logger.prototype, "log").mockImplementation();
    jest.spyOn(Logger.prototype, "warn").mockImplementation();
  });

  afterEach(() => {
    service.onModuleDestroy();
    history.onModuleDestroy();
    delete process.env.HISTORY_PATH;
    jest.restoreAllMocks();
  });

  describe("getMonth", () => {
    it("should load and parse a month", async () => {
      get.mockImplementation(ok(buildMonthSource()));

      expect(await service.getMonth(2026, 12)).toEqual(buildMonth());
      expect(get).toHaveBeenCalledWith("https://www.habous.gov.ma/data/horaires-2026-12.js", {
        signal: expect.any(AbortSignal),
        headers: { "User-Agent": expect.stringContaining("https://github.com/eoussama/2ndPillar") },
      });
      expect(Logger.prototype.warn).not.toHaveBeenCalled();
    });

    it("should follow the configuration", async () => {
      const timeout = jest.spyOn(AbortSignal, "timeout");

      Object.assign(process.env, { HABOUS_URL: "http://localhost:8099//", HABOUS_TIMEOUT: "500" });
      get.mockImplementation(ok(buildMonthSource()));

      await service.getMonth(2026, 12);

      expect(get).toHaveBeenCalledWith("http://localhost:8099/data/horaires-2026-12.js", expect.anything());
      expect(timeout).toHaveBeenCalledWith(500);
    });

    it("should load a month once", async () => {
      const read = jest.spyOn(cache, "get");

      get.mockImplementation(ok(buildMonthSource()));

      const [first, second] = await Promise.all([service.getMonth(2026, 12), service.getMonth(2026, 12)]);
      const third = await service.getMonth(2026, 12);

      expect(get).toHaveBeenCalledTimes(1);
      expect(read).toHaveBeenCalledTimes(1);
      expect(second).toBe(first);
      expect(third).toBe(first);
    });

    it("should load a month again once it expires", async () => {
      get.mockImplementation(ok(buildMonthSource()));

      await service.getMonth(2026, 12);
      now.mockReturnValue(NOW + 3600000);
      await service.getMonth(2026, 12);

      expect(get).toHaveBeenCalledTimes(2);
    });

    it("should keep serving an expired month when it cannot be loaded again", async () => {
      get.mockImplementationOnce(ok(buildMonthSource())).mockImplementation(down);

      const first = await service.getMonth(2026, 12);

      now.mockReturnValue(NOW + 3600000);

      expect(await service.getMonth(2026, 12)).toBe(first);
      expect(await service.getMonth(2026, 12)).toBe(first);

      // Once at first, then twice as a failure is tried again.
      expect(get).toHaveBeenCalledTimes(3);
    });

    it("should report a month that is not published", async () => {
      get.mockImplementation(status(404));

      expect(await service.getMonth(2027, 3)).toBeNull();

      now.mockReturnValue(NOW + 599999);
      expect(await service.getMonth(2027, 3)).toBeNull();
      expect(get).toHaveBeenCalledTimes(1);

      now.mockReturnValue(NOW + 600000);
      expect(await service.getMonth(2027, 3)).toBeNull();
      expect(get).toHaveBeenCalledTimes(2);
    });

    it("should still not have a month that was not published once the website is down", async () => {
      get.mockImplementationOnce(status(404)).mockImplementation(down);

      expect(await service.getMonth(2027, 1)).toBeNull();

      now.mockReturnValue(NOW + 600000);
      expect(await service.getMonth(2027, 1)).toBeNull();
      expect(get).toHaveBeenCalledTimes(3);
    });

    it("should not wait for a slow website to tell that a month was not published", async () => {
      losePatience();
      get.mockImplementationOnce(status(404)).mockImplementation(async () => new Promise(() => {}));

      await service.getMonth(2027, 1);
      now.mockReturnValue(NOW + 600000);

      expect(await service.getMonth(2027, 1)).toBeNull();
    });

    it("should report the cities whose details are missing", async () => {
      get.mockImplementation(ok(buildMonthSource().replace("\"c\":14", "\"c\":9998").replace("\"c\":94", "\"c\":9999")));

      await service.getMonth(2026, 12);

      expect(Logger.prototype.warn).toHaveBeenCalledWith("Cities to add to cities.const.ts: طنجة (9998), تاهلة (9999)");
    });

    it("should not ask for months that are too far away to be published", async () => {
      get.mockImplementation(status(404));

      expect(await service.getMonth(2024, 11)).toBeNull();
      expect(await service.getMonth(2028, 1)).toBeNull();
      expect(get).not.toHaveBeenCalled();

      expect(await service.getMonth(2024, 12)).toBeNull();
      expect(await service.getMonth(2027, 12)).toBeNull();
      expect(get).toHaveBeenCalledTimes(2);
    });

    it("should keep serving a month that was taken down", async () => {
      get.mockImplementationOnce(ok(buildMonthSource(2026, 10))).mockImplementation(status(404));

      const first = await service.getMonth(2026, 10);

      now.mockReturnValue(NOW + 3600000);

      expect(await service.getMonth(2026, 10)).toBe(first);
      expect(get).toHaveBeenCalledTimes(2);
      expect(service.getStatus().stale).toBe(false);
    });

    it("should not wait for a slow website when it has something to serve", async () => {
      losePatience(MS_PER_DAY);

      let answer: (response: Response) => void = () => {};

      get.mockImplementationOnce(ok(buildMonthSource())).mockImplementationOnce(async () => new Promise<Response>((resolve) => {
        answer = resolve;
      }));

      const first = await service.getMonth(2026, 12);

      now.mockReturnValue(NOW + 3600000);
      expect(await service.getMonth(2026, 12)).toBe(first);

      answer(new Response(buildMonthSource()));
      await new Promise(setImmediate);

      expect(await service.getMonth(2026, 12)).not.toBe(first);
      expect(get).toHaveBeenCalledTimes(2);
    });

    it("should wait for a slow website when it has nothing to serve", async () => {
      losePatience();
      get.mockImplementation(async (url: string) => {
        await sleep(50);

        return new Response(url.includes("horaires") ? buildMonthSource() : buildHijriSource());
      });

      expect(await Promise.all([service.getMonth(2026, 12), service.getAnchors()])).toEqual([buildMonth(), anchors]);
    });

    it("should report a month that cannot be loaded, and try again later", async () => {
      get.mockImplementationOnce(down).mockImplementationOnce(down).mockImplementation(ok(buildMonthSource()));

      await expect(service.getMonth(2026, 12)).rejects.toThrow(new BadGatewayException("The Ministry of Habous could not be reached or sent back something unexpected"));
      await expect(service.getMonth(2026, 12)).rejects.toThrow(BadGatewayException);
      expect(get).toHaveBeenCalledTimes(2);
      expect(Logger.prototype.warn).toHaveBeenCalledWith("Could not load data/horaires-2026-12.js: fetch failed");

      now.mockReturnValue(NOW + 30000);
      expect(await service.getMonth(2026, 12)).toEqual(buildMonth());
    });

    it("should not wait again for what could not be loaded, and have it once it is there", async () => {
      losePatience();

      let answer: (response: Response) => void = () => {};

      get.mockImplementationOnce(down).mockImplementationOnce(down).mockImplementation(async () => new Promise<Response>((resolve) => {
        answer = resolve;
      }));

      await expect(service.getMonth(2027, 1)).rejects.toThrow(BadGatewayException);

      now.mockReturnValue(NOW + 30000);
      await expect(service.getMonth(2027, 1)).rejects.toThrow(BadGatewayException);
      await expect(service.getMonth(2027, 1)).rejects.toThrow(BadGatewayException);
      expect(get).toHaveBeenCalledTimes(3);

      answer(new Response(buildMonthSource(2027, 1)));
      await new Promise(setImmediate);

      expect(await service.getMonth(2027, 1)).toEqual(buildMonth(2027, 1));
      expect(get).toHaveBeenCalledTimes(3);
    });

    it("should wait a little longer for what could not be loaded, as there is nothing to serve", async () => {
      losePatience(5000);
      get.mockImplementationOnce(down).mockImplementationOnce(down).mockImplementation(async () => {
        await sleep(50);

        return new Response(buildMonthSource(2027, 1));
      });

      await expect(service.getMonth(2027, 1)).rejects.toThrow(BadGatewayException);

      now.mockReturnValue(NOW + 30000);
      expect(await service.getMonth(2027, 1)).toEqual(buildMonth(2027, 1));
    });

    it("should report a month that cannot be parsed", async () => {
      get.mockImplementation(ok("<html>Just a moment...</html>"));

      await expect(service.getMonth(2026, 12)).rejects.toThrow(BadGatewayException);
    });

    it("should report a month that is not the requested one", async () => {
      get.mockImplementationOnce(ok(buildMonthSource(2026, 11))).mockImplementation(ok(buildMonthSource(2025, 12)));

      await expect(service.getMonth(2026, 12)).rejects.toThrow(BadGatewayException);
      expect(Logger.prototype.warn).toHaveBeenLastCalledWith(expect.stringContaining("Expected 2026-12, got 2026-11"));

      now.mockReturnValue(NOW + 30000);
      await expect(service.getMonth(2026, 12)).rejects.toThrow(BadGatewayException);
      expect(Logger.prototype.warn).toHaveBeenLastCalledWith(expect.stringContaining("Expected 2026-12, got 2025-12"));
    });

    it("should tell what the website answered", async () => {
      get.mockImplementation(status(503));

      await expect(service.getMonth(2026, 12)).rejects.toThrow(BadGatewayException);
      expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining("Unexpected status: 503"));
    });
  });

  describe("failures", () => {
    it("should get over a passing one", async () => {
      get.mockImplementationOnce(status(503)).mockImplementation(ok(buildMonthSource()));

      expect(await service.getMonth(2026, 12)).toEqual(buildMonth());
      expect(get).toHaveBeenCalledTimes(2);
    });

    it("should not ask again for what is not published", async () => {
      get.mockImplementation(status(404));

      expect(await service.getMonth(2026, 12)).toBeNull();
      expect(get).toHaveBeenCalledTimes(1);
    });
  });

  describe("cache", () => {
    it("should share what was loaded with the other instances", async () => {
      const write = jest.spyOn(cache, "set");
      const read = jest.spyOn(cache, "get");
      const other = create();

      get.mockImplementation(ok(buildMonthSource()));
      await service.getMonth(2026, 12);

      // For way longer than it is fresh, in case the website goes down.
      expect(write).toHaveBeenCalledWith("habous:data/horaires-2026-12.js", { value: buildMonth(), loadedAt: NOW }, 45 * MS_PER_DAY);

      expect(await other.getMonth(2026, 12)).toEqual(buildMonth());
      expect(await other.getMonth(2026, 12)).toEqual(buildMonth());
      expect(get).toHaveBeenCalledTimes(1);

      // It is kept in memory from there.
      expect(read).toHaveBeenCalledTimes(2);
    });

    it("should tell when the latest data was loaded, wherever it comes from", async () => {
      const other = create();

      get.mockImplementationOnce(ok(buildMonthSource())).mockImplementation(ok(buildHijriSource()));
      await service.getMonth(2026, 12);

      now.mockReturnValue(NOW + 1000);
      await other.getAnchors();
      await other.getMonth(2026, 12);

      expect(other.getStatus()).toEqual({ loadedAt: NOW + 1000, stale: false });
    });

    it("should be up to date again thanks to what another instance loaded", async () => {
      const other = create();

      get.mockImplementationOnce(down).mockImplementationOnce(down).mockImplementation(ok(buildMonthSource()));
      await expect(other.getMonth(2026, 12)).rejects.toThrow(BadGatewayException);
      expect(other.getStatus().stale).toBe(true);

      now.mockReturnValue(NOW + 30000);
      await service.getMonth(2026, 12);
      await other.getMonth(2026, 12);
      expect(other.getStatus().stale).toBe(false);
    });

    it("should not make what comes from it look newer than it is", async () => {
      get.mockImplementation(ok(buildMonthSource()));
      await service.getMonth(2026, 12);

      const other = create();

      now.mockReturnValue(NOW + 3000000);
      await other.getMonth(2026, 12);
      expect(get).toHaveBeenCalledTimes(1);

      now.mockReturnValue(NOW + 3600000);
      await other.getMonth(2026, 12);
      expect(get).toHaveBeenCalledTimes(2);
    });

    it("should serve what is outdated after a restart when the website is down", async () => {
      get.mockImplementationOnce(ok(buildMonthSource())).mockImplementation(down);
      await service.getMonth(2026, 12);
      now.mockReturnValue(NOW + 86400000);

      const restarted = create();

      expect(await restarted.getMonth(2026, 12)).toEqual(buildMonth());
      expect(restarted.getStatus()).toEqual({ loadedAt: NOW, stale: true });
    });

    it("should not wait for a slow website after a restart", async () => {
      losePatience();
      get.mockImplementationOnce(ok(buildMonthSource())).mockImplementation(async () => new Promise(() => {}));
      await service.getMonth(2026, 12);
      now.mockReturnValue(NOW + 7200000);

      expect(await create().getMonth(2026, 12)).toEqual(buildMonth());
    });

    it("should do without it", async () => {
      cache.up = false;
      get.mockImplementation(ok(buildMonthSource()));

      expect(await service.getMonth(2026, 12)).toEqual(buildMonth());
      expect(await service.getMonth(2026, 12)).toEqual(buildMonth());
      expect(get).toHaveBeenCalledTimes(1);
    });
  });

  describe("history", () => {
    // Redis only keeps what is recent, unlike the history.
    const forget = () => {
      cache.values.clear();
      service = create();
    };

    it("should serve a month that was taken down since", async () => {
      get.mockImplementationOnce(ok(buildMonthSource())).mockImplementation(status(404));
      await service.getMonth(2026, 12);
      forget();

      expect(await service.getMonth(2026, 12)).toEqual(buildMonth());
      expect(service.getStatus().stale).toBe(false);
    });

    it("should serve a month when the website is down", async () => {
      get.mockImplementationOnce(ok(buildMonthSource())).mockImplementation(down);
      await service.getMonth(2026, 12);
      forget();

      expect(await service.getMonth(2026, 12)).toEqual(buildMonth());
      expect(service.getStatus()).toEqual({ loadedAt: null, stale: true });
    });

    it("should not wait for a slow website", async () => {
      losePatience();
      get.mockImplementationOnce(ok(buildMonthSource())).mockImplementation(async () => new Promise(() => {}));
      await service.getMonth(2026, 12);
      forget();

      expect(await service.getMonth(2026, 12)).toEqual(buildMonth());
    });

    it("should serve the corrected month", async () => {
      get.mockImplementationOnce(ok(buildMonthSource())).mockImplementationOnce(ok(buildMonthSource().replace("05:01", "05:59"))).mockImplementation(down);
      await service.getMonth(2026, 12);
      now.mockReturnValue(NOW + 3600000);
      await service.getMonth(2026, 12);
      forget();

      expect((await service.getMonth(2026, 12))?.cities[0].days[0].fajr).toEqual("05:59");
    });

    it("should not replace a month with something unexpected", async () => {
      get.mockImplementationOnce(ok(buildMonthSource())).mockImplementation(ok("<html>Just a moment...</html>"));
      await service.getMonth(2026, 12);
      now.mockReturnValue(NOW + 3600000);
      await service.getMonth(2026, 12);
      forget();

      expect(await service.getMonth(2026, 12)).toEqual(buildMonth());
    });

    it("should serve the months that are too old to be published without asking for them", async () => {
      history.saveMonth(2020, 5, buildMonthSource(2020, 5));

      expect(await service.getMonth(2020, 5)).toEqual(buildMonth(2020, 5));
      expect(await service.getMonth(2020, 6)).toBeNull();
      expect(get).not.toHaveBeenCalled();
    });

    it("should ask the website for a month it cannot read", async () => {
      history.saveMonth(2026, 12, "damaged");
      get.mockImplementation(ok(buildMonthSource()));

      expect(await service.getMonth(2026, 12)).toEqual(buildMonth());
      expect(Logger.prototype.warn).toHaveBeenCalledWith("Could not read 2026-12 from the history: No month found");
      forget();

      // It was replaced by the one of the website.
      get.mockImplementation(down);
      expect(await service.getMonth(2026, 12)).toEqual(buildMonth());
    });

    it("should do without a month it cannot read", async () => {
      history.saveMonth(2020, 5, "damaged");
      history.saveMonth(2026, 12, "damaged");
      get.mockImplementation(down);

      expect(await service.getMonth(2020, 5)).toBeNull();
      await expect(service.getMonth(2026, 12)).rejects.toThrow(BadGatewayException);
    });

    it("should list the months", async () => {
      get.mockImplementation(ok(buildMonthSource()));
      history.saveMonth(2020, 5, buildMonthSource(2020, 5));
      await service.getMonth(2026, 12);

      expect(service.getMonths().map(({ year, month }) => [year, month])).toEqual([[2020, 5], [2026, 12]]);
    });

    it("should keep the month starts that are not announced anymore", async () => {
      const latest = `window.HIJRI = { mois: [{ debut: '2026-12-11', mois: 7, annee: 1448, duree: null }] };`;

      get.mockImplementationOnce(ok(buildHijriSource())).mockImplementation(ok(latest));
      await service.getAnchors();
      forget();

      expect(await service.getAnchors()).toEqual(anchors);
    });

    it("should have the month starts when the website is down", async () => {
      get.mockImplementationOnce(ok(buildHijriSource())).mockImplementation(down);
      await service.getAnchors();
      forget();

      expect(await service.getAnchors()).toEqual(anchors);
    });
  });

  describe("check", () => {
    const HOUR = 3_600_000;

    // Stands for a website that only has some months, all of them when none is given.
    const publish = (...months: string[]) => get.mockImplementation(async (url: string) => {
      const [, year, month] = /horaires-(\d{4})-(\d{2})/.exec(url) ?? [];

      if (!year) {
        return new Response(buildHijriSource());
      }

      return months.length === 0 || months.includes(`${year}-${month}`) ? new Response(buildMonthSource(Number(year), Number(month))) : new Response("", { status: 404 });
    });

    const list = () => service.getMonths().map(({ year, month }) => `${year}-${String(month).padStart(2, "0")}`);

    it("should keep everything that is published, even if nobody asks for it", async () => {
      publish("2026-09", "2026-11", "2026-12", "2027-01");
      await service.check();

      // September comes after a month that is missing: the ones before it are not asked for.
      expect(list()).toEqual(["2026-11", "2026-12", "2027-01"]);
      expect(history.getStarts()).toEqual(anchors);
      expect(get).toHaveBeenCalledTimes(6);
    });

    it("should not look for months that are too far away to be published", async () => {
      publish();
      await service.check();

      expect(list()).toHaveLength(37);
      expect([list().at(0), list().at(-1)]).toEqual(["2024-12", "2027-12"]);
      expect(get).toHaveBeenCalledTimes(38);
    });

    it("should not trust what is in Redis, which another instance may have loaded", async () => {
      publish("2026-12");
      await service.getMonth(2026, 12);
      history = new HistoryService();
      history.onModuleInit();
      service = create();
      await service.check();

      expect(list()).toEqual(["2026-12"]);
    });

    it("should check again the next day", async () => {
      const wait = jest.spyOn(globalThis, "setTimeout");

      publish("2026-12");
      await service.check();
      expect(wait).toHaveBeenLastCalledWith(expect.any(Function), MS_PER_DAY);

      publish("2026-12", "2027-01");
      (wait.mock.lastCall![0] as () => void)();
      await new Promise(resolve => setImmediate(resolve));

      expect(list()).toEqual(["2026-12", "2027-01"]);
    });

    it("should check again sooner after a failure, and still look for the rest", async () => {
      const wait = jest.spyOn(globalThis, "setTimeout");

      publish("2026-11", "2026-12");

      const website = get.getMockImplementation()!;

      get.mockImplementation(async (url: string) => url.includes("2026-12") ? down() : website(url));
      await service.check();

      expect(list()).toEqual(["2026-11"]);
      expect(wait).toHaveBeenLastCalledWith(expect.any(Function), HOUR);
    });

    it("should tell that the month starts cannot be read, whatever else is published", async () => {
      publish("2026-12");

      const website = get.getMockImplementation()!;

      get.mockImplementation(async (url: string) => url.includes("hijri") ? new Response("<html></html>") : website(url));
      await service.check();
      expect(service.getStatus()).toEqual({ loadedAt: NOW, stale: true });

      publish("2026-12");
      await service.check();
      expect(service.getStatus()).toEqual({ loadedAt: NOW, stale: false });
    });

    it("should not mind a month that could not be kept once it is taken down", async () => {
      const { database } = history as unknown as { database: DatabaseSync };

      // Nothing can be written for as long as it lasts.
      publish("2026-11", "2026-12");
      database.exec("pragma query_only = 1");
      await service.check();
      expect(history.isUp()).toBe(false);

      // It may still be there when the website cannot tell.
      database.exec("pragma query_only = 0");
      now.mockReturnValue(NOW + HOUR);
      get.mockImplementation(down);
      await service.check();
      expect(history.isUp()).toBe(false);

      now.mockReturnValue(NOW + MS_PER_DAY);
      publish("2026-12");
      await service.check();
      expect(list()).toEqual(["2026-12"]);
      expect(history.isUp()).toBe(true);
    });

    it("should still tell that a month could not be kept while it is published", async () => {
      const { database } = history as unknown as { database: DatabaseSync };

      publish("2026-12");
      database.exec("pragma query_only = 1");
      await service.check();
      now.mockReturnValue(NOW + MS_PER_DAY);
      await service.check();

      expect(history.isUp()).toBe(false);
    });

    it("should share what it is loading with whoever asks for it", async () => {
      let answer: (response: Response) => void = () => {};

      get.mockImplementation(async () => new Promise<Response>(resolve => answer = resolve));

      const checked = service.check();
      const starts = service.getAnchors();

      await new Promise(resolve => setImmediate(resolve));
      expect(get).toHaveBeenCalledTimes(1);

      service.onModuleDestroy();
      answer(new Response(buildHijriSource()));

      expect(await starts).toEqual(anchors);
      await checked;
    });

    it("should stop along with the application", async () => {
      const wait = jest.spyOn(globalThis, "setTimeout");

      publish("2026-12");

      const pending = service.check();

      service.onModuleDestroy();
      await pending;

      expect(get).toHaveBeenCalledTimes(1);
      expect(wait).not.toHaveBeenCalled();
    });

    it("should not check again once the application is stopped", async () => {
      const wait = jest.spyOn(globalThis, "setTimeout");
      const clear = jest.spyOn(globalThis, "clearTimeout");

      publish("2026-12");
      await service.check();
      service.onModuleDestroy();

      expect(clear).toHaveBeenCalledWith(wait.mock.results.at(-1)?.value);
    });

    it("should not make the application wait", () => {
      get.mockImplementation(async () => new Promise(() => {}));

      expect(service.onApplicationBootstrap()).toBeUndefined();
      expect(get).toHaveBeenCalledTimes(1);
    });
  });

  describe("getStatus", () => {
    it("should tell when data was loaded and whether it is out of date", async () => {
      expect(service.getStatus()).toEqual({ loadedAt: null, stale: false });

      get.mockImplementationOnce(ok(buildMonthSource())).mockImplementationOnce(down).mockImplementationOnce(down).mockImplementation(ok(buildMonthSource()));
      await service.getMonth(2026, 12);
      expect(service.getStatus()).toEqual({ loadedAt: NOW, stale: false });

      now.mockReturnValue(NOW + 3600000);
      await service.getMonth(2026, 12);
      expect(service.getStatus()).toEqual({ loadedAt: NOW, stale: true });

      now.mockReturnValue(NOW + 3600000 + 30000);
      await service.getMonth(2026, 12);
      expect(service.getStatus()).toEqual({ loadedAt: NOW + 3630000, stale: false });
    });

    it("should not mind months that are not published yet", async () => {
      get.mockImplementation(status(404));
      expect(await service.getMonth(2027, 1)).toBeNull();

      expect(service.getStatus().stale).toBe(false);
    });

    it("should get over a failure once the website answers, even without the month", async () => {
      get.mockImplementationOnce(down).mockImplementationOnce(down).mockImplementation(status(404));
      await expect(service.getMonth(2026, 12)).rejects.toThrow(BadGatewayException);
      expect(service.getStatus().stale).toBe(true);

      now.mockReturnValue(NOW + 30000);
      expect(await service.getMonth(2026, 12)).toBeNull();
      expect(service.getStatus().stale).toBe(false);
    });

    it("should not get over a failure for having loaded something else", async () => {
      get.mockImplementation(async (url: string) => new Response(url.includes("2026-12") ? buildMonthSource() : "", { status: url.includes("2027-01") ? 404 : 200 }));
      await service.getAnchors();
      await service.getMonth(2026, 12);
      await service.getMonth(2027, 1);

      expect(service.getStatus()).toEqual({ loadedAt: NOW, stale: true });
    });

    it("should tell about a failure until the check had the time to run into it again", async () => {
      get.mockImplementation(down);
      await expect(service.getMonth(2027, 12)).rejects.toThrow(BadGatewayException);

      now.mockReturnValue(NOW + 7199999);
      expect(service.getStatus().stale).toBe(true);

      now.mockReturnValue(NOW + 7200000);
      expect(service.getStatus().stale).toBe(false);
    });
  });

  describe("getAnchors", () => {
    it("should load and parse the announced month starts", async () => {
      get.mockImplementation(ok(buildHijriSource()));

      expect(await service.getAnchors()).toEqual(anchors);
      expect(get).toHaveBeenCalledWith("https://www.habous.gov.ma/data/hijri.js", expect.anything());
    });

    it("should have none when they cannot be loaded, and try again later", async () => {
      get.mockImplementationOnce(down).mockImplementationOnce(down).mockImplementation(ok(buildHijriSource()));

      expect(await service.getAnchors()).toEqual([]);
      expect(await service.getAnchors()).toEqual([]);
      expect(get).toHaveBeenCalledTimes(2);

      now.mockReturnValue(NOW + 30000);
      expect(await service.getAnchors()).toEqual(anchors);
    });

    it("should keep the ones it has when they cannot be parsed anymore", async () => {
      get.mockImplementationOnce(ok(buildHijriSource())).mockImplementation(ok("<html>Just a moment...</html>"));

      await service.getAnchors();
      now.mockReturnValue(NOW + 3600000);

      expect(await service.getAnchors()).toEqual(anchors);
    });

    it("should not take an empty list for an announcement", async () => {
      get.mockImplementation(ok(buildHijriSource([])));

      expect(await service.getAnchors()).toEqual([]);
      expect(service.getStatus().stale).toBe(true);
      expect(Logger.prototype.warn).toHaveBeenCalledWith("Could not load data/hijri.js: No month start found");
    });

    it("should have none when they are not published", async () => {
      get.mockImplementation(status(404));

      expect(await service.getAnchors()).toEqual([]);
    });

    it("should keep the ones it has when they are not published anymore", async () => {
      get.mockImplementationOnce(ok(buildHijriSource())).mockImplementation(status(404));

      await service.getAnchors();
      now.mockReturnValue(NOW + 3600000);

      expect(await service.getAnchors()).toEqual(anchors);
    });
  });

  describe("getCalendar", () => {
    it("should build the calendar from the announced month starts", async () => {
      get.mockImplementation(ok(buildHijriSource()));

      const calendar = await service.getCalendar();

      expect(calendar.isEstimated(1448, 6)).toBe(false);
      expect(calendar.toHijri(Math.floor(NOW / 86400000))).toEqual({ year: 1448, month: 7, day: 13, estimated: false });
    });

    it("should reuse the calendar until the month starts change", async () => {
      get.mockImplementation(ok(buildHijriSource()));

      const first = await service.getCalendar();

      expect(await service.getCalendar()).toBe(first);

      now.mockReturnValue(NOW + 3600000);
      expect(await service.getCalendar()).not.toBe(first);
    });

    it("should fall back to a calculated calendar", async () => {
      get.mockImplementation(down);

      const calendar = await service.getCalendar();

      expect(calendar.isEstimated(1448, 6)).toBe(true);
      expect(await service.getCalendar()).toBe(calendar);
    });
  });
});

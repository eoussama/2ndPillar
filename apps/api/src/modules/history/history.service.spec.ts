import { randomBytes } from "node:crypto";
import fs, { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { gzipSync } from "node:zlib";

import { parseHoraires } from "@2ndpillar/adhan";
import { getMonthLength, HijriCalendar } from "@2ndpillar/core";
import { Logger } from "@nestjs/common";

import { anchors, buildMonthSource, NOW } from "../../testing";
import { HistoryService } from "./history.service";



describe("historyService", () => {
  let folder: string;
  let path: string;
  let warn: jest.SpyInstance;
  let opened: HistoryService[];

  const create = (target = path) => {
    process.env.HISTORY_PATH = target;

    const service = new HistoryService();

    opened.push(service);
    service.onModuleInit();

    return service;
  };

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "2ndpillar-"));
    path = join(folder, "data/history.db");
    opened = [];
    jest.spyOn(Date, "now").mockReturnValue(NOW);
    jest.spyOn(Logger.prototype, "log").mockImplementation();
    warn = jest.spyOn(Logger.prototype, "warn").mockImplementation();
  });

  afterEach(() => {
    opened.forEach(service => service.onModuleDestroy());
    rmSync(folder, { recursive: true, force: true });
    delete process.env.HISTORY_PATH;
    jest.restoreAllMocks();
  });

  describe("months", () => {
    it("should keep a month as it was published", () => {
      const service = create();

      service.saveMonth(2026, 12, buildMonthSource());

      expect(service.getMonth(2026, 12)).toEqual(buildMonthSource());
      expect(service.getMonth(2026, 11)).toBeNull();
    });

    it("should still have it after a restart", () => {
      const first = create();

      first.saveMonth(2026, 12, buildMonthSource());
      first.onModuleDestroy();

      expect(create().getMonth(2026, 12)).toEqual(buildMonthSource());
    });

    it("should list them from the oldest to the latest", () => {
      const service = create();

      service.saveMonth(2027, 1, "c");
      service.saveMonth(2026, 9, "a");
      service.saveMonth(2026, 12, "b");

      expect(service.getMonths().map(({ year, month }) => [year, month])).toEqual([[2026, 9], [2026, 12], [2027, 1]]);
    });

    it("should follow the corrections", () => {
      const service = create();

      service.saveMonth(2026, 12, "before");
      service.saveMonth(2026, 12, "after");

      expect(service.getMonth(2026, 12)).toEqual("after");
      expect(service.getMonths()).toHaveLength(1);
    });

    it("should only tell about what changed", () => {
      const log = jest.spyOn(Logger.prototype, "log").mockImplementation();
      const service = create();

      service.saveMonth(2026, 12, "same");
      service.saveMonth(2026, 12, "same");
      service.saveMonth(2027, 1, "same");

      expect(log.mock.calls).toEqual([["Saved the prayer times of 2026-12"], ["Saved the prayer times of 2027-01"]]);
    });

    it("should tell what did not change no matter how it was compressed", () => {
      const other = create(join(folder, "other.db"));

      other.saveMonth(2026, 12, "same");
      other.onModuleDestroy();

      const database = new DatabaseSync(join(folder, "other.db"));

      database.prepare("update months set source = ?").run(gzipSync("same", { level: 0 }));
      database.close();

      const log = jest.spyOn(Logger.prototype, "log").mockClear();
      const service = create(join(folder, "other.db"));

      service.saveMonth(2026, 12, "same");

      expect(service.getMonth(2026, 12)).toEqual("same");
      expect(log).not.toHaveBeenCalled();
    });
  });

  describe("month starts", () => {
    it("should keep the ones that are not announced anymore", () => {
      const service = create();
      const next = { year: 1448, month: 8, start: "2027-01-09", length: null };

      expect(service.saveStarts(anchors)).toEqual(anchors);
      expect(service.saveStarts([next])).toEqual([...anchors, next]);
      expect(service.getStarts()).toEqual([...anchors, next]);
    });

    it("should follow the corrections", () => {
      const service = create();
      const corrected = { ...anchors[1], start: "2026-12-10", length: 29 };

      service.saveStarts(anchors);

      expect(service.saveStarts([corrected])).toEqual([anchors[0], corrected]);
      expect(service.getStarts()).toEqual([anchors[0], corrected]);
    });

    it("should give them from the oldest to the latest even when they are not kept", () => {
      const service = create();

      service.onModuleDestroy();

      expect(service.saveStarts(anchors.toReversed())).toEqual(anchors);
    });
  });

  describe("merge", () => {
    it("should add what is missing", () => {
      const other = create(join(folder, "other.db"));

      other.saveMonth(2026, 11, "theirs");
      other.saveMonth(2026, 12, "theirs");
      other.saveStarts([{ ...anchors[0], length: 29 }, anchors[1]]);
      other.onModuleDestroy();

      const service = create();

      service.saveMonth(2026, 12, "ours");
      service.saveStarts([anchors[0]]);
      service.merge(join(folder, "other.db"));

      expect(service.getMonth(2026, 11)).toEqual("theirs");
      expect(service.getMonth(2026, 12)).toEqual("ours");
      expect(service.getStarts()).toEqual(anchors);
    });

    it("should keep the latest version of a month", () => {
      const other = create(join(folder, "other.db"));
      const service = create();
      const saveAt = (history: HistoryService, month: number, source: string, time: number) => {
        jest.spyOn(Date, "now").mockReturnValue(time);
        history.saveMonth(2026, month, source);
      };

      saveAt(service, 10, "ours", 1_000);
      saveAt(other, 10, "theirs", 2_000);
      saveAt(service, 11, "ours", 2_000);
      saveAt(other, 11, "theirs", 1_000);
      saveAt(service, 12, "ours", 1_000);
      saveAt(other, 12, "theirs", 1_000);
      other.onModuleDestroy();
      service.merge(join(folder, "other.db"));

      expect([10, 11, 12].map(month => service.getMonth(2026, month))).toEqual(["theirs", "ours", "ours"]);

      // It is as recent as theirs from now on.
      saveAt(service, 10, "ours", 1_500);
      service.merge(join(folder, "other.db"));
      expect(service.getMonth(2026, 10)).toEqual("theirs");
    });

    it("should leave out the months that are damaged", () => {
      const other = create(join(folder, "other.db"));
      const service = create();

      service.saveMonth(2026, 11, "ours");
      other.saveMonth(2026, 11, "theirs");
      other.saveMonth(2026, 12, "theirs");
      other.saveMonth(2027, 1, "theirs");
      other.onModuleDestroy();

      const database = new DatabaseSync(join(folder, "other.db"));

      database.exec("update months set source = substr(source, 1, 12), saved_at = saved_at + 1000 where year = 2026");
      database.close();
      service.merge(join(folder, "other.db"));

      expect(service.isUp()).toBe(true);
      expect(service.getMonths()).toEqual([{ year: 2026, month: 11 }, { year: 2027, month: 1 }]);
      expect(service.getMonth(2026, 11)).toEqual("ours");
    });

    it("should be able to do it again", () => {
      const service = create();

      create(join(folder, "other.db")).onModuleDestroy();
      service.merge(join(folder, "other.db"));
      service.merge(join(folder, "other.db"));

      expect(service.isUp()).toBe(true);
    });

    it("should be told to have failed until month starts are written", () => {
      const service = create();

      writeFileSync(join(folder, "notes.txt"), "These are not the months you are looking for. ".repeat(100));
      service.merge(join(folder, "notes.txt"));
      expect(service.isUp()).toBe(false);

      service.saveStarts(anchors);
      expect(service.isUp()).toBe(true);
    });

    it("should start with the months next to the build", () => {
      const merge = jest.spyOn(HistoryService.prototype, "merge").mockImplementation();

      create();
      expect(merge).not.toHaveBeenCalled();

      jest.spyOn(fs, "existsSync").mockReturnValue(true);
      create();
      expect(merge).toHaveBeenCalledWith(join(__dirname, "assets/history.db"));
    });

    it("should have months to start with", () => {
      const service = create();

      service.merge(join(__dirname, "../../assets/history.db"));

      const months = service.getMonths();

      expect(warn).not.toHaveBeenCalled();
      expect(months.slice(0, 3).map(({ year, month }) => [year, month])).toEqual([[2026, 10], [2026, 11], [2026, 12]]);

      for (const { year, month } of months) {
        const data = parseHoraires(service.getMonth(year, month)!);

        expect([data.year, data.month]).toEqual([year, month]);
        expect(data.cities.length).toBeGreaterThan(100);
        expect(data.cities.every(({ days }) => days.length === getMonthLength(year, month))).toBe(true);
      }

      expect(new HijriCalendar(service.getStarts()).getMonthStart(1448, 5)).toEqual(Date.UTC(2026, 9, 13) / 86_400_000);
    });
  });

  describe("failures", () => {
    it("should not create anything until the application starts", () => {
      process.env.HISTORY_PATH = path;

      const service = new HistoryService();

      opened.push(service);

      expect(service.getMonths()).toEqual([]);
      expect(existsSync(path)).toBe(false);
      service.onModuleInit();
      expect(existsSync(path)).toBe(true);
    });

    it("should tell right away when the file cannot be opened", () => {
      writeFileSync(join(folder, "file"), "");

      const service = create(join(folder, "file/history.db"));

      expect(service.isUp()).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it("should do with the memory when the file cannot be opened", () => {
      writeFileSync(join(folder, "file"), "");

      const service = create(join(folder, "file/history.db"));

      service.saveMonth(2026, 12, "month");

      expect(service.getMonth(2026, 12)).toEqual("month");
      expect(service.isUp()).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("HISTORY_PATH"));
    });

    it("should leave a file that is not a database alone", () => {
      const other = join(folder, "notes.txt");

      writeFileSync(other, "These are not the months you are looking for. ".repeat(100));

      const before = readFileSync(other, "utf8");
      const service = create(other);

      service.saveMonth(2026, 12, "month");

      expect(service.isUp()).toBe(false);
      expect(service.getMonth(2026, 12)).toEqual("month");
      expect(readFileSync(other, "utf8")).toEqual(before);
    });

    it("should still read a file it cannot write to", () => {
      const first = create();

      first.saveMonth(2026, 12, "month");
      first.onModuleDestroy();
      chmodSync(path, 0o444);

      const service = create();

      service.saveMonth(2027, 1, "month");
      service.saveMonth(2027, 1, "month");
      chmodSync(path, 0o666);

      // Nothing is read-only for root, which some containers run the tests as.
      if (process.getuid?.() !== 0) {
        expect(service.getMonth(2026, 12)).toEqual("month");
        expect(service.getMonths()).toHaveLength(1);
        expect(service.isUp()).toBe(false);
        expect(warn).toHaveBeenCalledTimes(1);
      }
    });

    it("should tell that a month is missing for as long as it is", () => {
      const service = create();
      const { database } = service as unknown as { database: DatabaseSync };

      service.saveStarts(anchors);

      // Stands for a full disk, on which writing what is already there still works.
      const { page_count: size } = database.prepare("pragma page_count").get() as { page_count: number };
      const month = randomBytes(50_000).toString("hex");

      database.exec(`pragma max_page_count = ${size}`);
      service.saveMonth(2027, 1, month);
      service.saveStarts(anchors);

      expect(service.getMonths()).toEqual([]);
      expect(service.isUp()).toBe(false);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("The history could not be saved"));

      service.saveMonth(2027, 1, month);
      expect(warn).toHaveBeenCalledTimes(1);

      database.exec("pragma max_page_count = 10000");
      service.saveMonth(2027, 1, month);

      expect(service.getMonths()).toHaveLength(1);
      expect(service.isUp()).toBe(true);
    });

    it("should wait for another instance that is writing", () => {
      const { database } = create() as unknown as { database: DatabaseSync };

      expect(database.prepare("pragma busy_timeout").get()).toEqual({ timeout: 1_000 });
    });

    it("should do without what it cannot read", () => {
      const service = create();
      const other = new DatabaseSync(path);

      service.saveMonth(2026, 12, buildMonthSource());
      other.exec("drop table months");
      other.close();

      expect(service.getMonth(2026, 12)).toBeNull();
      expect(service.getMonths()).toEqual([]);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("The history could not be read"));
    });

    it("should be up otherwise", () => {
      const service = create();

      expect(service.isUp()).toBe(true);
      service.saveMonth(2026, 12, "month");
      expect(service.isUp()).toBe(true);
    });

    it("should not open the file again once the application stops", () => {
      const service = create();

      service.onModuleDestroy();
      rmSync(path);
      service.saveMonth(2026, 12, "month");

      expect(service.getMonth(2026, 12)).toBeNull();
      expect(service.saveStarts(anchors)).toEqual(anchors);
      expect(existsSync(path)).toBe(false);
      expect(service.isUp()).toBe(true);
      expect(warn).not.toHaveBeenCalled();
    });
  });
});

import type { THabousMonth } from "@2ndpillar/adhan";
import type { TDateParts, THijriAnchor } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import { setTimeout as wait } from "node:timers/promises";
import { CITIES, getHorairesPath, HABOUS_HIJRI_PATH, HABOUS_REACH, parseHijri, parseHoraires } from "@2ndpillar/adhan";
import { addMonths, fromEpochDay, getToday, HijriCalendar, MS_PER_DAY, toMonthIndex } from "@2ndpillar/core";
import { retry, toError, tryCatch, tryCatchSync } from "@eoussama/core";
import { BadGatewayException, Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from "@nestjs/common";
import { settings } from "../../core";
import { CacheService } from "../cache";
import { HistoryService } from "../history";



/**
 * @description
 * A file published by the Ministry of Habous.
 */
type TFile<T> = {

  /**
   * @description
   * The path of the file, relative to the website.
   */
  path: string;

  /**
   * @description
   * Parses the content of the file.
   */
  parse: (source: string) => T;

  /**
   * @description
   * Keeps what was just loaded for good, and gets what is served from now on.
   */
  save: (value: T, source: string) => T;

  /**
   * @description
   * Gets what was kept for good, null when nothing was.
   */
  recall: () => TNullable<T>;
};

/**
 * @description
 * A value kept in memory.
 */
type TEntry = {

  /**
   * @description
   * The value, null when it is not published.
   */
  value: unknown;

  /**
   * @description
   * Whether there is no value for having failed to load it.
   */
  failed: boolean;

  /**
   * @description
   * When the value has to be loaded again, in milliseconds since the Unix epoch.
   */
  expires: number;
};

/**
 * @description
 * A value kept in Redis.
 */
type TStoredEntry = {

  /**
   * @description
   * The value.
   */
  value: unknown;

  /**
   * @description
   * When the value was loaded, in milliseconds since the Unix epoch.
   */
  loadedAt: number;
};

/**
 * @description
 * State of the data published by the Ministry of Habous.
 */
export type THabousStatus = {

  /**
   * @description
   * When data was last loaded, in milliseconds since
   * the Unix epoch, null when none was so far.
   */
  loadedAt: TNullable<number>;

  /**
   * @description
   * Whether a file could not be loaded the last time it was asked for,
   * in which case what is served may be out of date.
   */
  stale: boolean;
};

/**
 * @description
 * Reads what the Moroccan Ministry of Habous and Islamic Affairs
 * publishes on its website: prayer times and Hijri month starts.
 *
 * What was loaded is kept in memory, and in Redis for restarts and for the other
 * instances of the API. It is also kept for good, which is what is served when the website
 * is unreachable or does not have it anymore.
 */
@Injectable()
export class HabousService implements OnApplicationBootstrap, OnModuleDestroy {
  // #region Properties

  /**
   * @description
   * How long what could not be loaded is not asked for again, in milliseconds.
   */
  private static readonly RETRY_DELAY = 30_000;

  /**
   * @description
   * How long what is not published is not asked for again, in milliseconds.
   */
  private static readonly UNPUBLISHED_DELAY = 600_000;

  /**
   * @description
   * How long loading data again is waited for before going by what is already known, in
   * milliseconds. There is more to gain from waiting when all there is to tell is a failure, but not
   * for as long as it takes: the website answers right away when it works, and who asks next gets
   * what was loaded in the meantime. What was loaded once is kept, so it never ends up as a failure.
   */
  private static readonly PATIENCE = { value: 1_000, failure: 3_000 };

  /**
   * @description
   * How long data is kept in Redis, in milliseconds (45 days). Way longer
   * than it is fresh for, as it has to outlive the outages of the website.
   */
  private static readonly RETENTION = 45 * MS_PER_DAY;

  /**
   * @description
   * How often the website is checked for what was published or
   * corrected, in milliseconds, and how soon after a failure.
   */
  private static readonly CHECK_DELAY = { success: MS_PER_DAY, failure: 3_600_000 };

  /**
   * @description
   * How long a file that could not be loaded is told about, in milliseconds. The check fails again
   * by then if it still matters, whereas nobody may ever ask again for a month that is not published.
   */
  private static readonly FAILURE_DURATION = 2 * HabousService.CHECK_DELAY.failure;

  /**
   * @description
   * What stands for the month starts when they could not be loaded, always
   * the same for the calendar built from it to be reused.
   */
  private static readonly NO_ANCHORS: ReadonlyArray<THijriAnchor> = [];

  private readonly logger = new Logger(HabousService.name);

  /**
   * @description
   * What was loaded, by path.
   */
  private readonly entries = new Map<string, TEntry>();

  /**
   * @description
   * What is being loaded, by path.
   */
  private readonly pending = new Map<string, Promise<unknown>>();

  /**
   * @description
   * What the website is being asked for, by path.
   */
  private readonly downloads = new Map<string, Promise<TNullable<TEntry>>>();

  /**
   * @description
   * The Hijri calendar along with the month starts it was built from.
   */
  private calendar?: { anchors: ReadonlyArray<THijriAnchor>; value: HijriCalendar };

  /**
   * @description
   * When data was last loaded, in milliseconds since the Unix epoch.
   */
  private loadedAt: TNullable<number> = null;

  /**
   * @description
   * When the files that could not be loaded last time were asked for, in milliseconds since
   * the Unix epoch, by path. Loading another file says nothing about them.
   */
  private readonly failures = new Map<string, number>();

  /**
   * @description
   * What the next check is waiting for.
   */
  private timer?: NodeJS.Timeout;

  /**
   * @description
   * Whether the application is stopping.
   */
  private stopped = false;

  // #endregion

  // #region Constructor

  constructor(
    private readonly cacheService: CacheService,
    private readonly historyService: HistoryService,
  ) { }

  // #endregion

  // #region Methods

  /**
   * @description
   * Checks the website as the application starts, without making it wait.
   */
  onApplicationBootstrap(): void {
    void this.check();
  }

  /**
   * @description
   * Stops checking the website as the application stops.
   */
  onModuleDestroy(): void {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  /**
   * @description
   * Loads everything the website has, then does it again every day. This is what keeps
   * a month for good even if nobody asks for it by the time it is taken down.
   *
   * @returns A promise that resolves once the website was checked.
   */
  async check(): Promise<void> {
    const startedAt = Date.now();

    // One after the other, there is no hurry.
    const errors = [
      (await tryCatch(this.download(this.getHijriFile())))[0],
      (await tryCatch(this.downloadMonths(0, HABOUS_REACH.after)))[0],
      (await tryCatch(this.downloadMonths(-1, -HABOUS_REACH.before)))[0],
    ];

    if (!this.stopped) {
      const hasFailed = errors.some(Boolean);

      if (!hasFailed) {
        this.historyService.forgetFailures(startedAt);
      }

      this.timer = setTimeout(() => void this.check(), HabousService.CHECK_DELAY[hasFailed ? "failure" : "success"]).unref();
    }
  }

  /**
   * @description
   * Gets the state of the data.
   *
   * @returns The state of the data.
   */
  getStatus(): THabousStatus {
    const since = Date.now() - HabousService.FAILURE_DURATION;

    return { loadedAt: this.loadedAt, stale: [...this.failures.values()].some(failedAt => failedAt > since) };
  }

  /**
   * @description
   * Lists the months there are prayer times for, whether or not they are still published.
   *
   * @returns The months, from the oldest to the latest.
   */
  getMonths(): Array<Pick<TDateParts, "year" | "month">> {
    return this.historyService.getMonths();
  }

  /**
   * @description
   * Gets the prayer times of a Gregorian month.
   *
   * @param year The Gregorian year.
   * @param month The Gregorian month, starting from 1.
   * @returns The prayer times of every city, null when the month never was published.
   * @throws {BadGatewayException} When the month could not be loaded.
   */
  async getMonth(year: number, month: number): Promise<TNullable<THabousMonth>> {
    const file = this.getMonthFile(year, month);
    const today = fromEpochDay(getToday(settings.utcOffset));
    const distance = toMonthIndex(year, month) - toMonthIndex(today.year, today.month);

    // The website is not to be bothered with whatever month the API is asked for.
    if (distance < -HABOUS_REACH.before || distance > HABOUS_REACH.after) {
      return file.recall();
    }

    return this.remember(file);
  }

  /**
   * @description
   * Gets the officially announced Hijri month starts. Hijri dates
   * are calculated for as long as they cannot be loaded.
   *
   * @returns The announced month starts, none when they could not be loaded.
   */
  async getAnchors(): Promise<ReadonlyArray<THijriAnchor>> {
    const [, anchors] = await tryCatch(this.remember(this.getHijriFile()));

    return anchors ?? HabousService.NO_ANCHORS;
  }

  /**
   * @description
   * Gets the Hijri calendar, built from the officially
   * announced month starts.
   *
   * @returns The Hijri calendar.
   */
  async getCalendar(): Promise<HijriCalendar> {
    const anchors = await this.getAnchors();

    if (this.calendar?.anchors !== anchors) {
      this.calendar = { anchors, value: new HijriCalendar(anchors) };
    }

    return this.calendar.value;
  }

  /**
   * @description
   * Gets the file of the prayer times of a Gregorian month.
   *
   * @param year The Gregorian year.
   * @param month The Gregorian month, starting from 1.
   * @returns The file.
   */
  private getMonthFile(year: number, month: number): TFile<THabousMonth> {
    return {
      path: getHorairesPath(year, month),
      parse: (source) => {
        const data = parseHoraires(source);

        if (data.year !== year || data.month !== month) {
          throw new Error(`Expected ${year}-${month}, got ${data.year}-${data.month}`);
        }

        const unknown = data.cities.filter(({ id }) => !(id in CITIES));

        if (unknown.length > 0) {
          this.logger.warn(`Cities to add to cities.const.ts: ${unknown.map(({ id, name }) => `${name} (${id})`).join(", ")}`);
        }

        return data;
      },
      save: (data, source) => {
        this.historyService.saveMonth(year, month, source);

        return data;
      },
      recall: () => {
        const source = this.historyService.getMonth(year, month);

        if (source === null) {
          return null;
        }

        const [error, data] = tryCatchSync(() => parseHoraires(source));

        // The website may still have it, which is worth more than failing here.
        if (error) {
          this.logger.warn(`Could not read ${year}-${month} from the history: ${error.message}`);
        }

        return data;
      },
    };
  }

  /**
   * @description
   * Gets the file of the Hijri month starts. It only has the latest
   * ones, the others are added to them from what was kept.
   *
   * @returns The file.
   */
  private getHijriFile(): TFile<ReadonlyArray<THijriAnchor>> {
    return {
      path: HABOUS_HIJRI_PATH,
      parse: (source) => {
        const starts = parseHijri(source);

        if (starts.length === 0) {
          throw new Error("No month start found");
        }

        return starts;
      },
      save: starts => this.historyService.saveStarts(starts),
      recall: () => {
        const starts = this.historyService.getStarts();

        return starts.length === 0 ? null : starts;
      },
    };
  }

  /**
   * @description
   * Gets a value from memory, loading it when it is missing or expired.
   * It is only loaded once no matter how many ask for it at the same time.
   *
   * @param file The file the value comes from.
   * @returns The value, null when it is not published.
   * @throws {BadGatewayException} When the value could not be loaded.
   */
  private async remember<T>(file: TFile<T>): Promise<TNullable<T>> {
    const { path } = file;
    const entry = this.entries.get(path);

    if (entry && entry.expires > Date.now()) {
      return this.read<T>(entry);
    }

    let pending = this.pending.get(path) as Promise<TEntry> | undefined;

    if (!pending) {
      pending = this.load(file).finally(() => this.pending.delete(path));
      this.pending.set(path, pending);
    }

    // A slow website is no reason to wait when there is already an answer, even if it is that there is none, or
    // that it could not be loaded: whoever can do without it is not to wait again for as long as the website is down.
    const patience = HabousService.PATIENCE[entry?.failed ? "failure" : "value"];
    const loaded = await Promise.race([pending, wait(patience, null, { ref: false })]);

    return this.read<T>(loaded ?? this.entries.get(path) ?? await pending);
  }

  /**
   * @description
   * Reads a value kept in memory.
   *
   * @param entry What is kept in memory.
   * @returns The value, null when it is not published.
   * @throws {BadGatewayException} When the value could not be loaded.
   */
  private read<T>(entry: TEntry): TNullable<T> {
    if (entry.failed) {
      throw new BadGatewayException("The Ministry of Habous could not be reached or sent back something unexpected");
    }

    return entry.value as TNullable<T>;
  }

  /**
   * @description
   * Loads a value, from Redis when it is still fresh, from the website otherwise.
   * An outdated value is kept being served when it cannot be loaded again.
   *
   * @param file The file the value comes from.
   * @returns What is kept in memory from now on.
   */
  private async load<T>(file: TFile<T>): Promise<TEntry> {
    const { path } = file;
    const stored = await this.cacheService.get<TStoredEntry>(this.getKey(path));

    if (stored) {
      this.loadedAt = Math.max(stored.loadedAt, this.loadedAt ?? 0);
    }

    if (stored && stored.loadedAt + settings.habousCacheTtl > Date.now()) {
      this.failures.delete(path);

      return this.keep(path, stored.value, stored.loadedAt + settings.habousCacheTtl);
    }

    const entry = this.entries.get(path);
    const known = entry?.value ?? stored?.value ?? file.recall();

    // Already outdated, it is only there for whoever does not wait for the website.
    if (known !== null) {
      this.keep(path, known, 0);
    }

    try {
      // Past months end up being taken down, which does not make them wrong.
      return await this.download(file) ?? this.keep(path, known, Date.now() + HabousService.UNPUBLISHED_DELAY);
    }
    catch {
      // Failures are remembered for a while too, not to keep asking a website that is down.
      // What was not published a moment ago still is not, as far as anyone knows.
      return this.keep(path, known, Date.now() + HabousService.RETRY_DELAY, known === null && entry?.failed !== false);
    }
  }

  /**
   * @description
   * Loads a value from the website, whatever is already known about it. The daily check and
   * whoever asks for it at the same time share the answer, for none to replace the other.
   *
   * @param file The file the value comes from.
   * @returns What is kept in memory from now on, null when the file is not published.
   * @throws {Error} When the file could not be loaded.
   */
  private async download<T>(file: TFile<T>): Promise<TNullable<TEntry>> {
    const { path } = file;
    let download = this.downloads.get(path);

    if (!download) {
      download = this.downloadFile(file).finally(() => this.downloads.delete(path));
      this.downloads.set(path, download);
    }

    return download;
  }

  /**
   * @description
   * Loads a value from the website and keeps it everywhere it is kept.
   *
   * @param file The file the value comes from.
   * @returns What is kept in memory from now on, null when the file is not published.
   * @throws {Error} When the file could not be loaded.
   */
  private async downloadFile<T>(file: TFile<T>): Promise<TNullable<TEntry>> {
    const { path } = file;

    try {
      const source = await this.fetch(path);

      if (source === null) {
        // The website answered, there is just nothing to load.
        this.failures.delete(path);

        return null;
      }

      const value = file.save(file.parse(source), source);
      const loadedAt = Date.now();

      this.loadedAt = loadedAt;
      this.failures.delete(path);
      void this.cacheService.set(this.getKey(path), { value, loadedAt } satisfies TStoredEntry, HabousService.RETENTION);

      return this.keep(path, value, loadedAt + settings.habousCacheTtl);
    }
    catch (error) {
      this.failures.set(path, Date.now());
      this.logger.warn(`Could not load ${path}: ${toError(error).message}`);

      throw error;
    }
  }

  /**
   * @description
   * Loads months from the website, up to the first one that is not published.
   *
   * @param first The first month, counted from the current one.
   * @param last The last month, counted from the current one, which may be before the first one.
   * @returns A promise that resolves once they are loaded.
   * @throws {Error} When a month could not be loaded.
   */
  private async downloadMonths(first: number, last: number): Promise<void> {
    const today = fromEpochDay(getToday(settings.utcOffset));
    const step = Math.sign(last - first);

    for (let offset = first; offset !== last + step && !this.stopped; offset += step) {
      const { year, month } = addMonths(today, offset);

      if (!await this.download(this.getMonthFile(year, month))) {
        return;
      }
    }
  }

  /**
   * @description
   * Gets the key a file is kept under in Redis.
   *
   * @param path The path of the file.
   * @returns The key.
   */
  private getKey(path: string): string {
    return `habous:${path}`;
  }

  /**
   * @description
   * Keeps a value in memory.
   *
   * @param path The path of the file the value comes from.
   * @param value The value, null when there is none.
   * @param expires When the value has to be loaded again, in milliseconds since the Unix epoch.
   * @param failed Whether there is no value for having failed to load it.
   * @returns What is kept in memory.
   */
  private keep(path: string, value: unknown, expires: number, failed = false): TEntry {
    const entry = { value, failed, expires };

    this.entries.set(path, entry);

    return entry;
  }

  /**
   * @description
   * Gets the content of a file published by the Ministry of Habous,
   * trying again once in case of a passing failure.
   *
   * @param path The path of the file.
   * @returns The content of the file, null when it is not published.
   */
  private async fetch(path: string): Promise<TNullable<string>> {
    const base = settings.habousUrl.replace(/\/+$/, "");

    return retry(async () => {
      const response = await fetch(`${base}/${path}`, {
        signal: AbortSignal.timeout(settings.habousTimeout),
        headers: { "User-Agent": "2ndPillar (+https://github.com/eoussama/2ndPillar)" },
      });

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw new Error(`Unexpected status: ${response.status}`);
      }

      return response.text();
    }, { retries: 1, delay: 250 });
  }

  // #endregion
}

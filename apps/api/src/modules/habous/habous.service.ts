import type { THabousMonth } from "@2ndpillar/adhan";
import type { THijriAnchor } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import { setTimeout as wait } from "node:timers/promises";
import { CITIES, getHorairesPath, HABOUS_HIJRI_PATH, HABOUS_URL, parseHijri, parseHoraires } from "@2ndpillar/adhan";
import { fromEpochDay, getToday, HijriCalendar, toMonthIndex } from "@2ndpillar/core";
import { retry, toError, tryCatch } from "@eoussama/core";
import { BadGatewayException, Injectable, Logger } from "@nestjs/common";
import { settings } from "../../core";
import { CacheService } from "../cache";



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
   * Whether data could not be loaded the last time it was asked for,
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
 * instances of the API. It keeps being served when the website is unreachable.
 */
@Injectable()
export class HabousService {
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
   * How long loading data again is waited for before
   * serving what is already there, in milliseconds.
   */
  private static readonly PATIENCE = 1_000;

  /**
   * @description
   * How long data is kept in Redis, in milliseconds (45 days). Way longer
   * than it is fresh for, as it has to outlive the outages of the website.
   */
  private static readonly RETENTION = 45 * 86_400_000;

  /**
   * @description
   * How many months before and after the current one may be published. The website only has
   * the latest ones, and is not to be bothered with whatever month the API is asked for.
   */
  private static readonly MONTHS = { before: 24, after: 12 };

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
   * The Hijri calendar along with the month starts it was built from.
   */
  private calendar?: { anchors: ReadonlyArray<THijriAnchor>; value: HijriCalendar };

  private status: THabousStatus = { loadedAt: null, stale: false };

  // #endregion

  // #region Constructor

  constructor(private readonly cacheService: CacheService) { }

  // #endregion

  // #region Methods

  /**
   * @description
   * Gets the state of the data.
   *
   * @returns The state of the data.
   */
  getStatus(): THabousStatus {
    return { ...this.status };
  }

  /**
   * @description
   * Gets the prayer times of a Gregorian month.
   *
   * @param year The Gregorian year.
   * @param month The Gregorian month, starting from 1.
   * @returns The prayer times of every city, null when the month is not published.
   * @throws {BadGatewayException} When the month could not be loaded.
   */
  async getMonth(year: number, month: number): Promise<TNullable<THabousMonth>> {
    const today = fromEpochDay(getToday(settings.utcOffset));
    const distance = toMonthIndex(year, month) - toMonthIndex(today.year, today.month);

    if (distance < -HabousService.MONTHS.before || distance > HabousService.MONTHS.after) {
      return null;
    }

    return this.remember(getHorairesPath(year, month), (source) => {
      const data = parseHoraires(source);

      if (data.year !== year || data.month !== month) {
        throw new Error(`Expected ${year}-${month}, got ${data.year}-${data.month}`);
      }

      const unknown = data.cities.filter(({ id }) => !(id in CITIES));

      if (unknown.length > 0) {
        this.logger.warn(`Cities to add to cities.const.ts: ${unknown.map(({ id, name }) => `${name} (${id})`).join(", ")}`);
      }

      return data;
    });
  }

  /**
   * @description
   * Gets the officially announced Hijri month starts. Hijri dates
   * are calculated for as long as they cannot be loaded.
   *
   * @returns The announced month starts, none when they could not be loaded.
   */
  async getAnchors(): Promise<ReadonlyArray<THijriAnchor>> {
    const [, anchors] = await tryCatch(this.remember(HABOUS_HIJRI_PATH, (source) => {
      const starts = parseHijri(source);

      if (starts.length === 0) {
        throw new Error("No month start found");
      }

      return starts;
    }));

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
   * Gets a value from memory, loading it when it is missing or expired.
   * It is only loaded once no matter how many ask for it at the same time.
   *
   * @param path The path of the file the value comes from.
   * @param parse Parses the content of the file.
   * @returns The value, null when it is not published.
   * @throws {BadGatewayException} When the value could not be loaded.
   */
  private async remember<T>(path: string, parse: (source: string) => T): Promise<TNullable<T>> {
    const entry = this.entries.get(path);

    if (entry && entry.expires > Date.now()) {
      return this.read<T>(entry);
    }

    let pending = this.pending.get(path) as Promise<TEntry> | undefined;

    if (!pending) {
      pending = this.load(path, parse).finally(() => this.pending.delete(path));
      this.pending.set(path, pending);
    }

    // A slow website is no reason to wait when there is already an answer, even if it is that there is none.
    const loaded = await Promise.race([pending, wait(HabousService.PATIENCE, null, { ref: false })]);
    const known = loaded ?? this.entries.get(path);

    return this.read<T>(known && !known.failed ? known : await pending);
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
   * @param path The path of the file the value comes from.
   * @param parse Parses the content of the file.
   * @returns What is kept in memory from now on.
   */
  private async load<T>(path: string, parse: (source: string) => T): Promise<TEntry> {
    const key = `habous:${path}`;
    const stored = await this.cacheService.get<TStoredEntry>(key);

    if (stored) {
      this.status = { ...this.status, loadedAt: Math.max(stored.loadedAt, this.status.loadedAt ?? 0) };
    }

    if (stored && stored.loadedAt + settings.habousCacheTtl > Date.now()) {
      this.status = { ...this.status, stale: false };

      return this.keep(path, stored.value, stored.loadedAt + settings.habousCacheTtl);
    }

    const entry = this.entries.get(path);
    const known = entry?.value ?? stored?.value ?? null;

    // Already outdated, it is only there for whoever does not wait for the website.
    if (stored && !entry?.value) {
      this.keep(path, stored.value, 0);
    }

    try {
      const source = await this.fetch(path);

      if (source === null) {
        // The website answered, there is just nothing to load.
        this.status = { ...this.status, stale: false };

        // Past months end up being taken down, which does not make them wrong.
        return this.keep(path, known, Date.now() + HabousService.UNPUBLISHED_DELAY);
      }

      const value = parse(source);
      const loadedAt = Date.now();

      this.status = { loadedAt, stale: false };
      void this.cacheService.set(key, { value, loadedAt } satisfies TStoredEntry, HabousService.RETENTION);

      return this.keep(path, value, loadedAt + settings.habousCacheTtl);
    }
    catch (error) {
      this.status = { ...this.status, stale: true };
      this.logger.warn(`Could not load ${path}: ${toError(error).message}`);

      // Failures are remembered for a while too, not to keep asking a website that is down.
      // What was not published a moment ago still is not, as far as anyone knows.
      return this.keep(path, known, Date.now() + HabousService.RETRY_DELAY, known === null && entry?.failed !== false);
    }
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
    const base = (settings.habousUrl || HABOUS_URL).replace(/\/+$/, "");

    return retry(async () => {
      const response = await fetch(`${base}/${path}`, {
        signal: AbortSignal.timeout(settings.habousTimeout),
        headers: {
          "Accept": "*/*",
          "User-Agent": "2ndPillar (+https://github.com/eoussama/2ndPillar)",
        },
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

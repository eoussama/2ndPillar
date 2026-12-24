import type { TDateParts, THijriAnchor } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { gunzipSync, gzipSync } from "node:zlib";
import { toMonthIndex } from "@2ndpillar/core";
import { toError, tryCatchSync } from "@eoussama/core";
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { settings } from "../../core/config/settings.config";



/**
 * @description
 * The months the API comes with, next to its build. It is the history of another
 * instance: copying a more recent one over it is all it takes to update it.
 */
const STARTING_HISTORY = join(__dirname, "assets/history.db");

/**
 * @description
 * Keeps every month that was ever published for good, in a SQLite database: the Ministry
 * of Habous ends up taking them down. Hijri month starts are kept too, for the dates
 * of a month to stay the ones that were announced.
 *
 * Failing to read or write the database is never an error: months are simply not found, nor kept.
 */
@Injectable()
export class HistoryService implements OnModuleInit, OnModuleDestroy {
  // #region Properties

  /**
   * @description
   * What the database is made of. Months are kept as they were published, compressed.
   */
  private static readonly SCHEMA = `
    create table if not exists months (
      year integer not null,
      month integer not null,
      source blob not null,
      saved_at integer not null,
      primary key (year, month)
    ) strict;

    create table if not exists hijri_months (
      year integer not null,
      month integer not null,
      start text not null,
      length integer,
      primary key (year, month)
    ) strict;
  `;

  private readonly logger = new Logger(HistoryService.name);

  /**
   * @description
   * The database, null until the application starts, as documenting the API does not
   * need one, and once it stops. Nothing is read nor written without it.
   */
  private database: TNullable<DatabaseSync> = null;

  /**
   * @description
   * Whether the file could not be opened, the memory being used in its place.
   */
  private temporary = false;

  /**
   * @description
   * What could not be written last time it had to be, and when that was, in milliseconds since
   * the Unix epoch. Writing something else says nothing about it: what is already there can be
   * written again to a full disk.
   */
  private readonly failures = new Map<string, number>();

  // #endregion

  // #region Methods

  /**
   * @description
   * Opens the database as the application starts, before anything needs it. The memory is used
   * when its file cannot be: the API works just as well, until it stops.
   */
  onModuleInit(): void {
    const path = settings.historyPath;

    try {
      mkdirSync(dirname(path), { recursive: true });
      this.database = this.create(path);
    }
    catch (error) {
      this.temporary = true;
      this.logger.warn(`Months will be forgotten once the API stops, HISTORY_PATH (${path}) cannot be used: ${toError(error).message}`);
      this.database = this.create(":memory:");
    }

    if (existsSync(STARTING_HISTORY)) {
      this.merge(STARTING_HISTORY);
    }
  }

  /**
   * @description
   * Whether months are being kept for good.
   *
   * @returns Whether they are.
   */
  isUp(): boolean {
    return !this.temporary && this.failures.size === 0;
  }

  /**
   * @description
   * Forgets what could not be written before everything that is published was written again:
   * what was not is not published anymore, and never will be written.
   *
   * @param since When it started to be written again, in milliseconds since the Unix epoch.
   */
  forgetFailures(since: number): void {
    for (const [name, failedAt] of this.failures) {
      if (failedAt < since) {
        this.failures.delete(name);
      }
    }
  }

  /**
   * @description
   * Lists the months that were kept.
   *
   * @returns The months, from the oldest to the latest.
   */
  getMonths(): Array<Pick<TDateParts, "year" | "month">> {
    return this.read(
      database => database.prepare("select year, month from months order by year, month").all() as Array<Pick<TDateParts, "year" | "month">>,
    ) ?? [];
  }

  /**
   * @description
   * Gets a month.
   *
   * @param year The Gregorian year.
   * @param month The Gregorian month, starting from 1.
   * @returns The month as it was published, null when it was not kept.
   */
  getMonth(year: number, month: number): TNullable<string> {
    return this.read((database) => {
      const row = database.prepare("select source from months where year = ? and month = ?").get(year, month);

      return row ? gunzipSync(row.source as Uint8Array).toString() : null;
    });
  }

  /**
   * @description
   * Keeps a month, in place of the one that was kept when it was corrected.
   *
   * @param year The Gregorian year.
   * @param month The Gregorian month, starting from 1.
   * @param source The month, as it was published.
   */
  saveMonth(year: number, month: number, source: string): void {
    const name = `${year}-${String(month).padStart(2, "0")}`;

    this.write(name, (database) => {
      // What is compressed is not worth comparing: it depends on the system it was compressed on.
      if (this.getMonth(year, month) === source) {
        return;
      }

      database.prepare(`
        insert into months (year, month, source, saved_at) values (?, ?, ?, ?)
        on conflict do update set source = excluded.source, saved_at = excluded.saved_at
      `).run(year, month, gzipSync(source), Date.now());

      this.logger.log(`Saved the prayer times of ${name}`);
    });
  }

  /**
   * @description
   * Gets the Hijri month starts that were kept.
   *
   * @returns The month starts, from the oldest to the latest.
   */
  getStarts(): THijriAnchor[] {
    return this.read(
      database => database.prepare("select year, month, start, length from hijri_months order by year, month").all() as THijriAnchor[],
    ) ?? [];
  }

  /**
   * @description
   * Keeps Hijri month starts, in place of the ones that were kept when they were corrected.
   *
   * @param starts The month starts, as they were announced.
   * @returns These month starts along with the ones that are not announced
   * anymore, from the oldest to the latest.
   */
  saveStarts(starts: ReadonlyArray<THijriAnchor>): THijriAnchor[] {
    this.write("starts", (database) => {
      const statement = database.prepare(`
        insert into hijri_months (year, month, start, length) values (?, ?, ?, ?)
        on conflict do update set start = excluded.start, length = excluded.length where (start, length) is not (excluded.start, excluded.length)
      `);

      for (const { year, month, start, length } of starts) {
        statement.run(year, month, start, length);
      }
    });

    // These are part of what is returned even when they could not be kept.
    const known = [...this.getStarts(), ...starts].map(start => [toMonthIndex(start.year, start.month), start] as const);

    return [...new Map(known)].sort(([a], [b]) => a - b).map(([, start]) => start);
  }

  /**
   * @description
   * Adds what another history has and this one does not, along with the months that were saved
   * there later: they may have been corrected in the meantime. The ones that are damaged are left out.
   *
   * @param path The path of the other history.
   */
  merge(path: string): void {
    // Told along with the month starts, which are written again and again unlike the rest of it.
    this.write("starts", (database) => {
      database.function("is_readable", source => Number(tryCatchSync(() => gunzipSync(source as Uint8Array))[0] === null));
      database.prepare("attach database ? as other").run(path);

      try {
        database.exec(`
          insert into months (year, month, source, saved_at) select year, month, source, saved_at from other.months where is_readable(source)
          on conflict do update set source = excluded.source, saved_at = excluded.saved_at where excluded.saved_at > months.saved_at;

          insert or ignore into hijri_months (year, month, start, length) select year, month, start, length from other.hijri_months;
        `);
      }
      finally {
        database.exec("detach database other");
      }
    });
  }

  /**
   * @description
   * Closes the database as the application stops.
   */
  onModuleDestroy(): void {
    this.database?.close();
    this.database = null;
  }

  /**
   * @description
   * Reads the database.
   *
   * @param action Reads it.
   * @returns What was read, null when it could not be.
   */
  private read<T>(action: (database: DatabaseSync) => T): TNullable<T> {
    if (!this.database) {
      return null;
    }

    try {
      return action(this.database);
    }
    catch (error) {
      this.logger.warn(`The history could not be read: ${toError(error).message}`);

      return null;
    }
  }

  /**
   * @description
   * Writes to the database. Failures are logged once, until it works again.
   *
   * @param name What is written.
   * @param action Writes it.
   */
  private write(name: string, action: (database: DatabaseSync) => void): void {
    if (!this.database) {
      return;
    }

    try {
      action(this.database);
      this.failures.delete(name);
    }
    catch (error) {
      if (this.failures.size === 0) {
        this.logger.warn(`The history could not be saved: ${toError(error).message}`);
      }

      this.failures.set(name, Date.now());
    }
  }

  /**
   * @description
   * Opens a database, creating it when it does not exist.
   *
   * @param path The path of its file.
   * @returns The database.
   */
  private create(path: string): DatabaseSync {
    // The class is called `Database` since Node.js 26.11, but not in its types nor in Node.js 24.
    // Another instance may be using the file, which is worth waiting for.
    const database = new DatabaseSync(path, { timeout: 1_000 });

    try {
      database.exec(HistoryService.SCHEMA);
    }
    catch (error) {
      database.close();

      throw error;
    }

    return database;
  }

  // #endregion
}

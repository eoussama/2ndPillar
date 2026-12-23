import { BadGatewayException, HttpException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

import { HijriCalendar, THijriAnchor } from '@eoussama/core';
import { HABOUS_HIJRI_PATH, HABOUS_URL, THabousMonth, getHorairesPath, parseHijri, parseHoraires } from '@eoussama/adhan';

/**
 * @description
 * A cached value.
 */
type TCacheEntry = {

  /**
   * @description
   * The cached value.
   */
  value: unknown

  /**
   * @description
   * When the value expires, in milliseconds since the Unix epoch.
   */
  expires: number
}

/**
 * @description
 * Reads what the Moroccan Ministry of Habous and Islamic Affairs
 * publishes on its website: prayer times and Hijri month starts.
 */
@Injectable()
export class HabousService {

  //#region Properties

  /**
   * @description
   * How long what could not be loaded is not asked for again, in milliseconds.
   */
  private static readonly RETRY_DELAY = 30000;

  private readonly logger = new Logger(HabousService.name);

  /**
   * @description
   * What was loaded, by key.
   */
  private readonly cache = new Map<string, TCacheEntry>();

  /**
   * @description
   * What is being loaded, by key.
   */
  private readonly pending = new Map<string, Promise<unknown>>();

  /**
   * @description
   * The Hijri calendar along with the month starts it was built from.
   */
  private calendar: { anchors: THijriAnchor[], value: HijriCalendar };

  //#endregion

  //#region Constructor

  constructor(private readonly configService: ConfigService) { }

  //#endregion

  //#region Methods

  /**
   * @description
   * Gets the prayer times of a Gregorian month.
   *
   * @param year The Gregorian year.
   * @param month The Gregorian month, starting from 1.
   *
   * @throws {NotFoundException} When the month is not published.
   * @throws {BadGatewayException} When the month could not be loaded.
   */
  async getMonth(year: number, month: number): Promise<THabousMonth> {
    const path = getHorairesPath(year, month);

    return this.remember(path, async () => {
      const data = parseHoraires(await this.fetch(path));

      if (data.year !== year || data.month !== month) {
        throw new Error(`Expected ${year}-${month}, got ${data.year}-${data.month}`);
      }

      return data;
    });
  }

  /**
   * @description
   * Gets the officially announced Hijri month starts,
   * none when they could not be loaded.
   */
  async getAnchors(): Promise<THijriAnchor[]> {
    try {
      return await this.remember(HABOUS_HIJRI_PATH, async () => {
        const anchors = parseHijri(await this.fetch(HABOUS_HIJRI_PATH));

        if (anchors.length === 0) {
          throw new Error('No month start found');
        }

        return anchors;
      });
    } catch {
      // Hijri dates are calculated until the announcements can be loaded again.
      return this.store<THijriAnchor[]>(HABOUS_HIJRI_PATH, [], HabousService.RETRY_DELAY);
    }
  }

  /**
   * @description
   * Gets the Hijri calendar, built from the officially
   * announced month starts.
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
   * Gets a value from the cache, loading it when it is missing or expired.
   * An expired value is kept being served when it cannot be loaded again.
   *
   * @param key The key of the value.
   * @param load Loads the value.
   */
  private async remember<T>(key: string, load: () => Promise<T>): Promise<T> {
    const entry = this.cache.get(key);

    if (entry && entry.expires > Date.now()) {
      if (entry.value instanceof HttpException) {
        throw entry.value;
      }

      return entry.value as T;
    }

    if (!this.pending.has(key)) {
      this.pending.set(key, load().finally(() => this.pending.delete(key)));
    }

    try {
      return this.store(key, await this.pending.get(key) as T, this.getTtl());
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw this.store(key, error, HabousService.RETRY_DELAY);
      }

      this.logger.warn(`Could not load ${key}: ${error instanceof Error ? error.message : error}`);

      if (entry && !(entry.value instanceof HttpException)) {
        return this.store(key, entry.value as T, HabousService.RETRY_DELAY);
      }

      // Failures are remembered for a while too, not to keep asking a website that is down.
      throw this.store(
        key,
        new BadGatewayException('The Ministry of Habous could not be reached or sent back something unexpected'),
        HabousService.RETRY_DELAY
      );
    }
  }

  /**
   * @description
   * Stores a value in the cache.
   *
   * @param key The key of the value.
   * @param value The value to store.
   * @param ttl How long the value is kept, in milliseconds.
   */
  private store<T>(key: string, value: T, ttl: number): T {
    this.cache.set(key, { value, expires: Date.now() + ttl });

    return value;
  }

  /**
   * @description
   * Gets a file published by the Ministry of Habous.
   *
   * @param path The path of the file.
   */
  private async fetch(path: string): Promise<string> {
    const base = this.configService.get<string>('HABOUS_URL') || HABOUS_URL;
    const timeout = parseInt(this.configService.get<string>('HABOUS_TIMEOUT'), 10) || 10000;

    try {
      const response = await axios.get<string>(`${base.replace(/\/+$/, '')}/${path}`, {
        timeout,
        responseType: 'text',
        transformResponse: data => data,
        headers: {
          'Accept': '*/*',
          'User-Agent': '2ndPillar (+https://github.com/eoussama/2ndPillar)'
        }
      });

      return String(response.data);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        throw new NotFoundException('Not published by the Ministry of Habous');
      }

      throw error;
    }
  }

  /**
   * @description
   * Gets how long what was loaded is kept, in milliseconds.
   */
  private getTtl(): number {
    const ttl = parseInt(this.configService.get<string>('HABOUS_CACHE_TTL'), 10);

    return Number.isNaN(ttl) ? 3600000 : ttl;
  }

  //#endregion
}

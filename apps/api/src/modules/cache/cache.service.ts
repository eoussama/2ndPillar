import type { TNullable } from "@eoussama/core";
import { toError, tryCatch } from "@eoussama/core";
import { Inject, Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { Redis } from "ioredis";
import { REDIS } from "./redis.provider";



/**
 * @description
 * Keeps values in Redis. Losing Redis while the API is running
 * is never an error: values are simply not found, nor kept.
 */
@Injectable()
export class CacheService implements OnModuleDestroy {
  // #region Properties

  private readonly logger = new Logger(CacheService.name);

  /**
   * @description
   * Whether Redis failed last time it was used.
   */
  private failing = false;

  // #endregion

  // #region Constructor

  constructor(@Inject(REDIS) private readonly redis: Redis) {
    // Without a listener, every failed attempt to connect is printed to the console.
    this.redis.on("error", error => this.report(error));
  }

  // #endregion

  // #region Methods

  /**
   * @description
   * Connects to Redis.
   *
   * @returns A promise that resolves once connected.
   * @throws {Error} When Redis is unreachable.
   */
  async connect(): Promise<void> {
    if (this.redis.status === "wait") {
      await this.redis.connect();
    }

    await this.redis.ping();
  }

  /**
   * @description
   * Whether Redis is reachable.
   *
   * @returns Whether Redis answers.
   */
  async isUp(): Promise<boolean> {
    const [error] = await tryCatch(this.redis.ping());

    return error === null;
  }

  /**
   * @description
   * Gets a value, null when it is not there.
   *
   * @param key The key of the value.
   * @returns The value, null when it is missing or could not be read.
   */
  async get<T>(key: string): Promise<TNullable<T>> {
    const [error, value] = await tryCatch(async () => {
      const content = await this.redis.get(key);

      return content === null ? null : JSON.parse(content) as T;
    });

    if (error) {
      this.report(error);

      return null;
    }

    this.failing = false;

    return value;
  }

  /**
   * @description
   * Keeps a value.
   *
   * @param key The key of the value.
   * @param value The value.
   * @param ttl How long the value is kept, in milliseconds.
   * @returns A promise that resolves once the value is stored, or failed to be.
   */
  async set(key: string, value: unknown, ttl: number): Promise<void> {
    const [error] = await tryCatch(this.redis.set(key, JSON.stringify(value), "PX", ttl));

    if (error) {
      this.report(error);
    }
  }

  /**
   * @description
   * Disconnects as the application stops.
   */
  onModuleDestroy(): void {
    this.redis.disconnect();
  }

  /**
   * @description
   * Logs that Redis is failing, once until it works again.
   *
   * @param error The error.
   */
  private report(error: unknown): void {
    if (!this.failing) {
      this.failing = true;
      this.logger.warn(`Redis failed: ${toError(error).message}`);
    }
  }

  // #endregion
}

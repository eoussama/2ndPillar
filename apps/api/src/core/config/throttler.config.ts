import type { TNullable } from "@eoussama/core";
import type { ThrottlerModuleOptions, ThrottlerStorage } from "@nestjs/throttler";
import type { Redis } from "ioredis";
import { toError } from "@eoussama/core";
import { ThrottlerStorageRedisService } from "@nest-lab/throttler-storage-redis";
import { applyDecorators, Logger } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { SkipThrottle, Throttle, ThrottlerGuard, ThrottlerStorageService } from "@nestjs/throttler";
import { settings } from "./settings.config";



/**
 * @description
 * Counts requests in Redis, and in memory for as long as Redis is
 * unreachable, so that neither the API nor its limits go down with it.
 */
export class ResilientThrottlerStorage implements ThrottlerStorage {
  // #region Properties

  /**
   * @description
   * How long Redis is left alone after it failed, in milliseconds,
   * for requests not to wait for it one after the other.
   */
  private static readonly RETRY_DELAY = 5_000;

  private readonly logger = new Logger(ResilientThrottlerStorage.name);

  /**
   * @description
   * When Redis can be used again, in milliseconds since the
   * Unix epoch, null when it did not fail last time.
   */
  private retryAt: TNullable<number> = null;

  // #endregion

  // #region Constructor

  constructor(
    private readonly primary: ThrottlerStorage,
    private readonly fallback: ThrottlerStorage = new ThrottlerStorageService(),
  ) { }

  // #endregion

  // #region Methods

  /**
   * @description
   * Counts a request.
   *
   * @param args What to count, and up to how many.
   * @returns How many there were so far.
   */
  async increment(...args: Parameters<ThrottlerStorage["increment"]>): ReturnType<ThrottlerStorage["increment"]> {
    if (this.retryAt !== null && this.retryAt > Date.now()) {
      return this.fallback.increment(...args);
    }

    try {
      const record = await this.primary.increment(...args);

      this.retryAt = null;

      return record;
    }
    catch (error) {
      if (this.retryAt === null) {
        this.logger.warn(`Counting requests in memory, Redis failed: ${toError(error).message}`);
      }

      this.retryAt = Date.now() + ResilientThrottlerStorage.RETRY_DELAY;

      return this.fallback.increment(...args);
    }
  }

  // #endregion
}

/**
 * @description
 * Gets how requests are limited: over a minute, and over
 * a second not to let them all come at once.
 *
 * @param redis The Redis client.
 * @returns The options of the throttler module.
 */
export function getThrottlerConfig(redis: Redis): ThrottlerModuleOptions {
  return {
    throttlers: [
      { name: "default", ttl: settings.throttleTtl, limit: settings.throttleLimit },
      { name: "burst", ttl: settings.throttleBurstTtl, limit: settings.throttleBurstLimit },
    ],
    errorMessage: "Too many requests",
    storage: new ResilientThrottlerStorage(new ThrottlerStorageRedisService(redis)),
  };
}

/**
 * @description
 * Raises the limit of a calendar feed: Google, Apple and the likes load
 * them on behalf of all of their users from a handful of addresses.
 *
 * @returns The decorator.
 */
export function ThrottleFeed() {
  return applyDecorators(
    SkipThrottle({ burst: true }),
    Throttle({ default: { limit: () => settings.throttleFeedLimit, ttl: () => settings.throttleTtl } }),
  );
}

export const throttlerProvider = {
  provide: APP_GUARD,
  useClass: ThrottlerGuard,
};

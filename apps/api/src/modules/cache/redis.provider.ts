import type { Provider } from "@nestjs/common";
import { Redis } from "ioredis";
import { settings } from "../../core/config/settings.config";



/**
 * @description
 * Token of the Redis client.
 */
export const REDIS = Symbol("REDIS");

/**
 * @description
 * The Redis client. It only connects once it is told to or once it is used, and
 * gives up on a command quickly: whatever relies on it knows how to do without.
 */
export const redisProvider: Provider = {
  provide: REDIS,
  useFactory: () => new Redis(settings.redisUrl, {
    lazyConnect: true,
    enableOfflineQueue: false,
    connectTimeout: 5_000,
    commandTimeout: 1_000,
    keyPrefix: "2ndpillar:",
    retryStrategy: attempt => Math.min(attempt * 250, 5_000),
  }),
};

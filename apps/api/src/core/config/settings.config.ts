import type { TNullable } from "@eoussama/core";
import process from "node:process";



/**
 * @description
 * Reads a variable of the environment, falling back
 * to a default value when it is missing or empty.
 *
 * @param name The name of the variable.
 * @param fallback The default value.
 * @returns The value of the variable, without the spaces around it.
 */
export function readString(name: string, fallback: string): string {
  return process.env[name]?.trim() || fallback;
}

/**
 * @description
 * Reads a number of the environment, falling back to a
 * default value when it is missing or not a whole number.
 *
 * @param name The name of the variable.
 * @param fallback The default value.
 * @returns The value of the variable.
 */
export function readNumber(name: string, fallback: number): number {
  const value = readString(name, "");

  return /^-?\d+$/.test(value) ? Number.parseInt(value, 10) : fallback;
}

/**
 * @description
 * Reads which proxies are trusted to tell the address of the client.
 *
 * Trusting them all would let anyone make up an address to get around
 * the rate limits, `true` is therefore read as a single proxy.
 *
 * @returns A number of proxies or a list of addresses, null when none is trusted.
 */
export function readTrustedProxies(): TNullable<number | string> {
  const value = readString("API_TRUST_PROXY", "false");

  if (value === "false" || value === "0") {
    return null;
  }

  if (value === "true") {
    return 1;
  }

  return /^\d+$/.test(value) ? Number.parseInt(value, 10) : value;
}

/**
 * @description
 * Settings of the API, read from the environment.
 */
export const settings = {
  get port() { return readNumber("API_PORT", 3000); },
  get version() { return readString("API_VERSION", "1"); },
  get prefix() { return readString("API_PREFIX", "api"); },
  get release() { return readString("API_RELEASE", "dev"); },

  get docsPath() { return readString("API_DOCS_PATH", "docs"); },
  get docsCdn() { return readString("API_DOCS_CDN", ""); },

  get utcOffset() { return readNumber("API_UTC_OFFSET", 0); },
  get trustedProxies() { return readTrustedProxies(); },

  get throttleTtl() { return readNumber("API_THROTTLE_TTL", 60_000); },
  get throttleLimit() { return readNumber("API_THROTTLE_LIMIT", 120); },
  get throttleBurstTtl() { return readNumber("API_THROTTLE_BURST_TTL", 1_000); },
  get throttleBurstLimit() { return readNumber("API_THROTTLE_BURST_LIMIT", 20); },
  get throttleFeedLimit() { return readNumber("API_THROTTLE_FEED_LIMIT", 1_200); },

  get redisUrl() { return readString("REDIS_URL", "redis://localhost:6379"); },
  get historyPath() { return readString("HISTORY_PATH", "data/history.db"); },

  get habousUrl() { return readString("HABOUS_URL", ""); },
  get habousTimeout() { return readNumber("HABOUS_TIMEOUT", 10_000); },
  get habousCacheTtl() { return readNumber("HABOUS_CACHE_TTL", 3_600_000); },
};

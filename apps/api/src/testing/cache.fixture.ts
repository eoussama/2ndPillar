import type { TNullable } from "@eoussama/core";
import type { CacheService } from "../modules/cache";



/**
 * @description
 * Stands for Redis. Values go through JSON just like they do for real.
 */
export class MemoryCacheService implements Pick<CacheService, "isUp" | "get" | "set"> {
  // #region Properties

  /**
   * @description
   * The values, by key.
   */
  readonly values = new Map<string, string>();

  /**
   * @description
   * Whether Redis is reachable.
   */
  up = true;

  // #endregion

  // #region Methods

  /**
   * @description
   * Whether Redis is reachable.
   *
   * @returns Whether it is.
   */
  async isUp(): Promise<boolean> {
    return this.up;
  }

  /**
   * @description
   * Reads a value.
   *
   * @param key The key of the value.
   * @returns The value, null when it is missing.
   */
  async get<T>(key: string): Promise<TNullable<T>> {
    const value = this.values.get(key);

    return this.up && value !== undefined ? JSON.parse(value) as T : null;
  }

  /**
   * @description
   * Stores a value.
   *
   * @param key The key of the value.
   * @param value The value.
   * @returns A promise that resolves once it is stored.
   */
  async set(key: string, value: unknown): Promise<void> {
    if (this.up) {
      this.values.set(key, JSON.stringify(value));
    }
  }

  // #endregion
}

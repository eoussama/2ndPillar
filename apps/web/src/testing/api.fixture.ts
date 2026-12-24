import { FakeApi as Api } from "@2ndpillar/testing/fake-api";
import { vi } from "vitest";



export { at, CITIES, NOW } from "@2ndpillar/testing/fake-api";

/**
 * @description
 * Stands for the API, wherever the page sends its requests from.
 */
export class FakeApi extends Api {
  // #region Methods

  /**
   * @description
   * Makes the page send its requests to it.
   *
   * @returns Itself.
   */
  install(): this {
    vi.stubGlobal("fetch", async (url: URL) => this.answer(new URL(url)));

    return this;
  }

  // #endregion
}

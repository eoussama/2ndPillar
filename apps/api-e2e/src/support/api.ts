import process from "node:process";
import { startApi, startMinistry, waitForApi } from "@2ndpillar/testing";



/**
 * @description
 * Address of the API to test, when it is one that is already running, such as a container.
 */
const E2E_URL = process.env.E2E_URL?.replace(/\/$/, "");

/**
 * @description
 * Address of the API being tested.
 */
let api = "";

/**
 * @description
 * Describes what only the build of the API can be asked for.
 */
export const describeBuild = E2E_URL ? describe.skip : describe;

/**
 * @description
 * Gets the address of something the API has.
 *
 * @param path Its path.
 * @returns Its address.
 */
export function getUrl(path: string): string {
  return `${api}${path}`;
}

/**
 * @description
 * Starts the build of the API for the tests of a file, along with a website that stands
 * for the one of the Ministry of Habous. `E2E_URL` targets another API instead.
 */
export function useApi(): void {
  // What was started, even when the rest of it could not be.
  const started: Array<{ stop: () => Promise<void> | void }> = [];

  beforeAll(async () => {
    if (E2E_URL) {
      api = E2E_URL;

      return waitForApi(api);
    }

    const ministry = await startMinistry();

    started.push(ministry);

    const server = await startApi({ HABOUS_URL: ministry.url });

    started.push(server);
    api = server.url;
  });

  afterAll(async () => {
    for (const { stop } of started.toReversed()) {
      await stop();
    }
  });
}

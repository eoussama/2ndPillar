import type { ChildProcess } from "node:child_process";
import { spawn } from "node:child_process";
import { join } from "node:path";
import process from "node:process";
import { setTimeout } from "node:timers/promises";



/**
 * @description
 * Path of the build of the API.
 */
export const MAIN = join(__dirname, "../../../../dist/apps/api/main.js");

/**
 * @description
 * Address of the API being tested. `E2E_URL` targets one that is already running, such as a
 * container, instead of starting the build.
 */
export const URL = (process.env.E2E_URL ?? `http://localhost:${process.env.E2E_PORT ?? 3999}`).replace(/\/$/, "");

/**
 * @description
 * Starts the build of the API, without the website of the Ministry of Habous
 * for the tests not to depend on it: it only has the months it comes with.
 *
 * @param env The variables of the environment.
 * @returns The process of the API.
 */
export function start(env: Record<string, string> = {}): ChildProcess {
  return spawn(process.execPath, [MAIN], {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NODE_OPTIONS: "", HABOUS_URL: "http://127.0.0.1:1", HISTORY_PATH: ":memory:", ...env },
  });
}

/**
 * @description
 * Waits for the API to answer.
 *
 * @param server The process of the API, when it was started here.
 * @returns A promise that resolves once the API answers.
 * @throws {Error} When it exits or does not answer within 30 seconds.
 */
export async function waitUntilReady(server?: ChildProcess): Promise<void> {
  for (let attempt = 0; attempt < 150; attempt++) {
    if (typeof server?.exitCode === "number") {
      throw new TypeError(`The API exited with code ${server.exitCode}`);
    }

    const response = await fetch(`${URL}/healthz`).catch(() => null);

    if (response?.ok) {
      return;
    }

    await setTimeout(200);
  }

  throw new Error(`The API did not answer on ${URL}`);
}

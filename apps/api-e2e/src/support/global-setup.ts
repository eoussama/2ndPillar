import type { ChildProcess } from "node:child_process";
import process from "node:process";
import { start, URL, waitUntilReady } from "./server";



declare global {
  // eslint-disable-next-line vars-on-top
  var __SERVER__: ChildProcess | undefined;
}

/**
 * @description
 * Starts the API, unless the tests target one that is already running.
 *
 * @returns A promise that resolves once it answers.
 */
export default async function setup() {
  if (process.env.E2E_URL) {
    return waitUntilReady();
  }

  const server = start({ API_PORT: new globalThis.URL(URL).port });

  globalThis.__SERVER__ = server;
  server.stderr?.pipe(process.stderr);

  // What is not read would end up blocking the API.
  server.stdout?.resume();

  try {
    await waitUntilReady(server);
  }
  catch (error) {
    server.kill();
    throw error;
  }
}

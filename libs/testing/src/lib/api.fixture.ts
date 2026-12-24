import type { ChildProcess } from "node:child_process";
import type { AddressInfo } from "node:net";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";
import { join } from "node:path";
import process from "node:process";
import { setTimeout } from "node:timers/promises";
import { Redis } from "ioredis";



/**
 * @description
 * An API that was started for the tests.
 */
export type TStartedApi = {

  /**
   * @description
   * Its address.
   */
  url: string;

  /**
   * @description
   * The address of what it keeps in Redis, for another one to share it.
   */
  redis: string;

  /**
   * @description
   * Stops it, and removes what it left in Redis.
   *
   * @returns A promise that resolves once it stopped.
   */
  stop: () => Promise<void>;
};

/**
 * @description
 * Path of the build of the API.
 */
const MAIN = join(__dirname, "../../../../dist/apps/api/main.js");

/**
 * @description
 * Starts the build of the API, without waiting for it. It only has the months it comes with,
 * unless it is told where to find a website that stands for the one of the Ministry of Habous.
 *
 * @param env The variables of the environment.
 * @returns The process of the API.
 */
export function spawnApi(env: Record<string, string>): ChildProcess {
  // Whoever runs the tests may have settings of their own, in a `.env` file as well.
  const inherited = Object.entries(process.env).filter(([name]) => !/^(?:API|HABOUS|HISTORY)_|^NODE_OPTIONS$/.test(name));

  return spawn(process.execPath, [MAIN], {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...Object.fromEntries(inherited), NODE_ENV: "test", HABOUS_URL: "http://127.0.0.1:1", HISTORY_PATH: ":memory:", ...env },
  });
}

/**
 * @description
 * Finds a port nothing listens to. An API that was left running would otherwise answer in place
 * of the one being tested.
 *
 * @returns The port.
 */
async function findPort(): Promise<number> {
  const server = createServer().listen(0, "127.0.0.1");

  await once(server, "listening");

  const { port } = server.address() as AddressInfo;

  server.close();
  await once(server, "close");

  return port;
}

/**
 * @description
 * Waits for the API to answer.
 *
 * @param url Its address.
 * @param server Its process, when it was started here.
 * @returns A promise that resolves once the API answers.
 * @throws {Error} When it exits or does not answer within 30 seconds.
 */
export async function waitForApi(url: string, server?: ChildProcess): Promise<void> {
  for (let attempt = 0; attempt < 150; attempt++) {
    if (typeof server?.exitCode === "number") {
      throw new TypeError(`The API exited with code ${server.exitCode}`);
    }

    const response = await fetch(`${url}/healthz`).catch(() => null);

    if (response?.ok) {
      return;
    }

    await setTimeout(200);
  }

  throw new Error(`The API did not answer on ${url}`);
}

/**
 * @description
 * Starts the build of the API, and waits for it. What it keeps in Redis is its own: neither
 * the other tests nor whoever uses the same Redis for development are to find it.
 *
 * @param env The variables of the environment.
 * @returns The API.
 */
export async function startApi(env: Record<string, string> = {}): Promise<TStartedApi> {
  const prefix = `2ndpillar-e2e:${randomUUID()}:`;
  const address = new URL(process.env.REDIS_URL || "redis://localhost:6379");
  const port = await findPort();

  address.searchParams.set("keyPrefix", prefix);

  const redis = address.href;

  // Not `localhost`: requests would come from two addresses, each with its own limits.
  const url = `http://127.0.0.1:${port}`;
  const server = spawnApi({ API_PORT: String(port), REDIS_URL: redis, ...env });

  // What is not read would end up blocking it.
  server.stdout?.resume();
  server.stderr?.pipe(process.stderr);

  const stop = async () => {
    if (server.exitCode === null && server.signalCode === null) {
      server.kill();
      await once(server, "exit");
    }

    // Redis may be what kept the API from starting: there is no use in trying again.
    const client = new Redis(redis, { retryStrategy: () => null });

    client.on("error", () => {});

    try {
      const keys = await client.keys(`${prefix}*`);

      if (keys.length > 0) {
        await client.unlink(keys.map(key => key.slice(prefix.length)));
      }
    }
    finally {
      client.disconnect();
    }
  };

  try {
    await waitForApi(url, server);
  }
  catch (error) {
    // Why it did not start is what there is to know, not what it could not leave behind.
    await stop().catch(() => {});
    throw error;
  }

  return { url, redis, stop };
}

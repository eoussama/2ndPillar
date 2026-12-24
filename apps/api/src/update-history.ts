import type { CacheService } from "./modules/cache";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";
import { toGregorianMonth } from "@2ndpillar/core";
import { HabousService } from "./modules/habous";
import { HistoryService } from "./modules/history";



/**
 * @description
 * Stands for Redis: what is downloaded is only saved in the history.
 */
const NO_CACHE = { set: async () => undefined } as unknown as CacheService;

/**
 * @description
 * Reads the months of a history.
 *
 * @param history The history.
 * @returns What was published for each month, by name, from the oldest to the latest.
 */
function readMonths(history: HistoryService): Map<string, string | null> {
  return new Map(history.getMonths().map(({ year, month }) => [`${toGregorianMonth(month).name.en} ${year}`, history.getMonth(year, month)]));
}

/**
 * @description
 * Tells what changed from a history to another, as the message of a commit. It comes with the
 * checksum of these months, for the same ones to have another message once they are corrected.
 *
 * @param before The months there were.
 * @param after The months there are.
 * @returns The message, null when nothing changed.
 */
function describe(before: Map<string, string | null>, after: Map<string, string | null>): string | null {
  const list = new Intl.ListFormat("en");
  const added = [...after.keys()].filter(name => !before.has(name));
  const corrected = [...after.keys()].filter(name => before.has(name) && before.get(name) !== after.get(name));

  if (added.length + corrected.length === 0) {
    return null;
  }

  const checksum = createHash("sha256").update(JSON.stringify([...added, ...corrected].map(name => after.get(name)))).digest("hex");

  return [
    added.length > 0 ? `feat: added ${list.format(added)} to the history` : `fix: corrected ${list.format(corrected)} in the history`,
    "",
    ...added.map(name => `- Added the prayer times of ${name}`),
    ...corrected.map(name => `- Corrected the prayer times of ${name}`),
    "",
    `Checksum: ${checksum.slice(0, 12)}`,
    "",
  ].join("\n");
}

/**
 * @description
 * Makes sure that nothing went wrong with a history.
 *
 * @param history The history.
 * @param path The path of the file it was about to read.
 * @throws {Error} When something did.
 */
function expectUp(history: HistoryService, path: string): void {
  if (!history.isUp()) {
    throw new Error(`${path} could not be read, the history was left as it was`);
  }
}

/**
 * Adds what the ministry has published since to the history the API comes with, for a new server
 * not to miss the months that were taken down before it started.
 *
 * node dist/apps/api/update-history.js [--with history.db] [--message message.txt]
 *
 * The months of another history can be added along with them, such as the one of a running API. The
 * ones both of them have are the ones that were saved last, unless they are still published.
 * The message is the one to commit the file with, which is only written when there is something new.
 *
 * @returns A promise that resolves once the file is up to date.
 */
async function update(): Promise<void> {
  const { values: { history: path, with: other, message: messagePath } } = parseArgs({
    args: process.argv.slice(2),
    options: {
      history: { type: "string", default: "apps/api/src/assets/history.db" },
      with: { type: "string" },
      message: { type: "string" },
    },
  });

  if (other !== undefined && !existsSync(other)) {
    throw new Error(`${other} does not exist`);
  }

  // Opening the file may already change it, and so does the start of a Hijri month: it is only
  // replaced once there is a month to commit.
  const folder = mkdtempSync(join(tmpdir(), "2ndpillar-"));
  const copy = join(folder, "history.db");
  const history = new HistoryService();
  const habous = new HabousService(NO_CACHE, history);

  try {
    copyFileSync(path, copy);
    process.env.HISTORY_PATH = copy;
    history.onModuleInit();

    const before = readMonths(history);

    if (other !== undefined) {
      history.merge(other);
      expectUp(history, other);
    }

    // What is still published takes the place of the rest.
    await habous.check();

    if (habous.getStatus().stale) {
      throw new Error("The website of the ministry could not be read, the history was left as it was");
    }

    expectUp(history, path);

    const message = describe(before, readMonths(history));

    if (message) {
      copyFileSync(copy, path);
    }

    if (message && messagePath !== undefined) {
      writeFileSync(messagePath, message);
    }

    process.stdout.write(message ?? "Nothing new was published\n");
  }
  finally {
    history.onModuleDestroy();
    rmSync(folder, { recursive: true });
  }
}

/**
 * @description
 * Resolves once it is over, whether it worked or not.
 */
export const done = update().catch((error) => {
  console.error(error);
  process.exit(1);
});

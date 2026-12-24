import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";

import TestRunner from "jest-runner";



/**
 * @description
 * Path of the names of the tests of each file, which the first run finds out for the next ones.
 */
const TESTS = join(import.meta.dirname, "stryker.tests.json");

/**
 * @description
 * Runs the tests Stryker asks for, and nothing more. On its own, Jest opens every file to find
 * out which ones have these tests, and goes on after one of them failed, which is all there is
 * to know. This takes far longer than the tests: many files start the whole API.
 */
export default class MutationRunner extends TestRunner {
  /**
   * @description
   * Runs the tests of the files that have some to run, until one fails.
   *
   * @param {import("jest-runner").Test[]} tests The files.
   * @param {import("jest-runner").TestWatcher} watcher What tells when to stop.
   * @param {import("jest-runner").TestRunnerOptions} options How to run them.
   * @returns {Promise<void>} When they are done.
   */
  async runTests(tests, watcher, options) {
    const { testNamePattern } = this._globalConfig;
    const asked = testNamePattern && new RegExp(testNamePattern, "i");
    const known = existsSync(TESTS) ? JSON.parse(readFileSync(TESTS, "utf8")) : {};
    const files = tests.filter(({ path }) => !asked || !known[path] || known[path].some(name => asked.test(name)));
    const found = {};
    let isFailed = false;

    this.on("test-file-success", ([{ path }, result]) => {
      found[path] = result.testResults.map(({ fullName }) => fullName);
      isFailed ||= result.numFailingTests > 0 || !!result.testExecError;
    });

    // The one of the file that is broken first, then the deepest ones: they test
    // a single file as well, while the ones at the top start everything.
    const [broken = ""] = this._globalConfig.nonFlagArgs;
    const own = resolve(broken).replace(/\.ts$/, ".spec.ts");

    files.sort((a, b) => Number(b.path === own) - Number(a.path === own) || getDepth(b.path) - getDepth(a.path));

    for (const file of files) {
      if (!isFailed) {
        await super.runTests([file], watcher, options);
      }
    }

    // The first run is the one nothing is changed for.
    if (!process.env.__STRYKER_ACTIVE_MUTANT__) {
      writeFileSync(TESTS, JSON.stringify(found));
    }
  }
}

/**
 * @description
 * Gets how many folders a file is in.
 *
 * @param {string} path The path of the file.
 * @returns {number} The number of folders.
 */
function getDepth(path) {
  return path.split(/[\\/]/).length;
}

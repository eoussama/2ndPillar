import process from "node:process";



/**
 * @description
 * Gets how the tests of a project are tested: its code is broken in every way there is, one at
 * a time, and at least one test has to fail each time.
 *
 * @param {string} project The path of the project, from the root of the repository.
 * @param {"jest" | "vitest"} runner What runs its tests.
 * @returns {object} The configuration of Stryker.
 */
export function mutate(project, runner = "jest") {
  return {
    // Names, dates and coordinates are data: a test of theirs would only repeat them.
    mutate: [
      `${project}/src/**/*.{ts,tsx}`,
      "!**/*.{spec,const}.{ts,tsx}",
      "!**/strings.ts",
      "!**/*.d.ts",
      "!**/testing/**",
      "!**/index.ts",
    ],
    ignorePatterns: ["/.env", "/.nx", "/assets", "/coverage", "/data", "/dist", "/infra", "/tmp"],
    // pnpm keeps the packages apart, Stryker does not find the runner on its own.
    plugins: [`@stryker-mutator/${runner}-runner`, "./stryker.preset.mjs"],
    ignorers: ["texts"],
    testRunner: runner,
    ...runner === "jest"
      ? { jest: { configFile: `${project}/jest.config.ts`, config: { runner: "<rootDir>/../../stryker.runner.mjs" } } }
      : { vitest: { configFile: `${project}/vitest.config.mts` } },
    testRunnerNodeArgs: ["--experimental-vm-modules", "--disable-warning=ExperimentalWarning"],
    clearTextReporter: { logTests: false, reportTests: false },
    htmlReporter: { fileName: `coverage/mutation/${project}/index.html` },
    tempDirName: `tmp/stryker/${project}`,
    concurrency: "50%",

    // A test that takes longer than this never ends, a busy computer is only slow.
    timeoutMS: 20_000,

    // Every run tells `--incremental` what does not have to be tested again. It is not the default
    // as it knows nothing of what the code and its tests rely on, such as another project.
    incremental: true,
    incrementalFile: `coverage/mutation/${project}/incremental.json`,
    force: !process.argv.includes("--incremental"),
  };
}

/**
 * @description
 * Tells why a part of the code is left alone, if it is: what documents
 * the API and what is translated are texts, wherever they are written.
 *
 * @param {import("@babel/traverse").NodePath} path The part of the code.
 * @returns {string | undefined} The reason, none when it is not left alone.
 */
function getReason(path) {
  if (path.isCallExpression() && /^Api[A-Z]/.test(path.node.callee.name)) {
    return "It documents the API.";
  }

  if (path.isObjectExpression() && ["ar", "en"].every(lang => path.node.properties.some(({ key }) => key?.name === lang))) {
    return "It is a translation.";
  }
}

export const strykerPlugins = [{ kind: "Ignore", name: "texts", value: { shouldIgnore: getReason } }];

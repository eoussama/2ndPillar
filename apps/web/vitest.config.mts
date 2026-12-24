import type { CoverageV8Options } from "vitest/node";
import { join } from "node:path";
import process from "node:process";
import { defineConfig, mergeConfig } from "vitest/config";
import website from "./vite.config.mts";



// Dates are the ones of Morocco wherever this runs: away from it, what forgets to say so fails.
process.env.TZ = "America/New_York";

/**
 * @description
 * Whether a branch was added by the compiler of Solid: how it keeps the element of a `ref`, and
 * how it only updates what changed. Neither is part of the source, where there is nothing to test.
 *
 * @param node The part of the compiled code.
 * @param type What it is counted as.
 * @returns What to leave out.
 */
const isCompiled: NonNullable<CoverageV8Options["ignoreNode"]> = (node, type) => {
  const condition = node.type === "LogicalExpression" ? node.left : node.type === "ConditionalExpression" && node.test;

  // Only the names the compiler makes up start this way.
  return type === "branch" && /"name":"_(?:ref|p)\$/.test(JSON.stringify(condition)) && "ignore-this-and-nested-nodes";
};

export default defineConfig(env => mergeConfig(website(env), defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    environmentOptions: { jsdom: { url: "https://2ndpillar.example.com/" } },
    setupFiles: ["src/testing/setup.ts"],
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    coverage: {
      include: ["src/**/*.{ts,tsx}", "plugins/*.mts"],
      exclude: ["src/testing/**", "src/**/index.ts", "src/**/*.d.ts"],
      reporter: ["text", "html"],
      reportsDirectory: join(import.meta.dirname, "../../coverage/apps/web"),
      thresholds: { 100: true },
      ignoreNode: isCompiled,
    },
  },
})));

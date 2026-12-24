import type { CoverageV8Options } from "vitest/node";
import { join } from "node:path";
import process from "node:process";
import { defineConfig, mergeConfig } from "vitest/config";
import website from "./vite.config.mts";



// Dates are the ones of Morocco wherever this runs: away from it, what forgets to say so fails.
process.env.TZ = "America/New_York";

const root = import.meta.dirname;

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
  if (type !== "branch") {
    return false;
  }

  // `typeof _ref$ === "function" || … ? … : …`
  const isRef = node.type === "ConditionalExpression"
    && node.test.type === "LogicalExpression"
    && node.test.left.type === "BinaryExpression"
    && node.test.left.left.type === "UnaryExpression"
    && node.test.left.left.argument.type === "Identifier"
    && node.test.left.left.argument.name.startsWith("_ref$");

  // `value !== _p$?.value && …` or `(value !== _p$?.value || …) && …`
  let first = node;

  while (first.type === "LogicalExpression") {
    first = first.left;
  }

  const isUpdate = first.type === "BinaryExpression"
    && first.right.type === "ChainExpression"
    && first.right.expression.type === "MemberExpression"
    && first.right.expression.object.type === "Identifier"
    && first.right.expression.object.name.startsWith("_p$");

  return (isRef || isUpdate) && "ignore-this-and-nested-nodes";
};

export default defineConfig(env => mergeConfig(website(env), defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    environmentOptions: { jsdom: { url: "https://2ndpillar.example.com/" } },
    include: ["src/**/*.spec.{ts,tsx}"],
    setupFiles: ["src/testing/setup.ts"],
    restoreMocks: true,
    unstubGlobals: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/testing/**", "src/**/index.ts", "src/**/*.d.ts", "src/**/*.spec.{ts,tsx}"],
      reporter: ["text", "html"],
      reportsDirectory: join(root, "../../coverage/apps/web"),
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
      ignoreNode: isCompiled,
    },
  },
})));

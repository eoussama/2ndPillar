const process = require("node:process");
const nxPreset = require("@nx/jest/preset").default;



// Dates are the ones of Morocco wherever this runs: away from it, what forgets to say so fails.
process.env.TZ = "America/New_York";

module.exports = {
  ...nxPreset,
  testEnvironment: "node",
  transform: {
    "^.+\\.[tj]s$": ["ts-jest", { tsconfig: "<rootDir>/tsconfig.spec.json" }],
  },

  // Everything has to be tested, besides what stands for something else in the tests and what
  // only exports the files next to it.
  collectCoverageFrom: ["src/**/*.ts", "!src/testing/**", "!src/**/index.ts"],
  coverageReporters: ["text", "html"],
  coverageThreshold: { global: { statements: 100, branches: 100, functions: 100, lines: 100 } },
};

module.exports = {
  displayName: "api-e2e",
  preset: "../../jest.preset.js",
  globalSetup: "<rootDir>/src/support/global-setup.ts",
  globalTeardown: "<rootDir>/src/support/global-teardown.ts",
  coverageDirectory: "../../coverage/api-e2e",
};

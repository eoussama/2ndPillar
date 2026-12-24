module.exports = {
  displayName: "api-e2e",
  preset: "../../jest.preset.js",
  coverageDirectory: "../../coverage/api-e2e",

  // Most start the API, and wait for it.
  testTimeout: 60_000,
};

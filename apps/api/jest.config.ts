module.exports = {
  displayName: "api",
  preset: "../../jest.preset.js",
  coverageDirectory: "../../coverage/apps/api",

  // Some load the whole application, which is compiled the first time.
  testTimeout: 60_000,
};

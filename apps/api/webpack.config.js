const { join } = require("node:path");
const { NxAppWebpackPlugin } = require("@nx/webpack/app-plugin");



module.exports = {
  output: {
    path: join(__dirname, "../../dist/apps/api"),
  },
  plugins: [
    new NxAppWebpackPlugin({
      target: "node",
      compiler: "tsc",
      main: "./src/main.ts",
      additionalEntryPoints: [
        { entryName: "openapi", entryPath: "./src/openapi.ts" },
        { entryName: "update-history", entryPath: "./src/update-history.ts" },
      ],
      tsConfig: "./tsconfig.app.json",
      assets: ["./src/assets"],
      // `pnpm typecheck` checks everything at once, tests included.
      skipTypeChecking: true,
      optimization: false,
      outputHashing: "none",
      generatePackageJson: true,
    }),
  ],
};

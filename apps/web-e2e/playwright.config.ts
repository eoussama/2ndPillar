import process from "node:process";
import { defineConfig, devices } from "@playwright/test";
import { SITE } from "./src/support/site";



/**
 * @description
 * What a page looks like, which is checked at every size already.
 */
const LOOKS = /(?:accessibility|responsive)\.spec\.ts/;

export default defineConfig({
  testDir: "src",
  outputDir: "../../dist/playwright/results",
  reporter: [["list"], ["html", { open: "never", outputFolder: "../../dist/playwright/report" }]],
  globalSetup: "./src/support/global-setup.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,

  use: {
    baseURL: SITE,
    locale: "en-US",

    // The times are the ones of Morocco wherever the visitor is.
    timezoneId: "America/New_York",
    contextOptions: { reducedMotion: "reduce" },

    // It would go on answering in the place of what a test stands for.
    serviceWorkers: "block",
    trace: process.env.CI ? "on-first-retry" : "retain-on-failure",
  },

  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"], testIgnore: LOOKS },
    { name: "webkit", use: devices["Desktop Safari"], testIgnore: LOOKS },
    { name: "iphone", use: devices["iPhone 15"], testIgnore: LOOKS },
    { name: "android", use: devices["Pixel 7"], testIgnore: LOOKS },
  ],
});

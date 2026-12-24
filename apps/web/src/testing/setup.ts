import { Language } from "@2ndpillar/core";
import { flush } from "solid-js";
import { afterEach, beforeEach, vi } from "vitest";
import { NOW } from "./api.fixture";
import { browser, installBrowser } from "./browser.fixture";



installBrowser();

beforeEach(async () => {
  vi.useFakeTimers({ now: NOW });

  // Once the browser has what it needs to load it.
  const { setPreferences } = await import("../preferences");

  setPreferences({ lang: Language.English, city: 14, alarm: null, prayers: {}, sunrise: false, theme: "auto" });
  flush();
  localStorage.clear();
  browser.isStill = true;
  browser.isTouch = false;
  browser.print.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  document.documentElement.removeAttribute("data-theme");
});

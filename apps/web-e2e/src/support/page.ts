import type { Page } from "@playwright/test";
import { toCity } from "@2ndpillar/adhan";
import { at, FakeApi, NOW } from "@2ndpillar/testing/fake-api";
import { AxeBuilder } from "@axe-core/playwright";
import { test as base, expect } from "@playwright/test";



export { expect };

/**
 * @description
 * What browsers only complain about because of Playwright: the workers it blocks, and what it
 * measures while the page is loading.
 */
const NOISE = /blocked by Playwright|Layout was forced before the page was fully loaded/;

/**
 * @description
 * Languages of a browser, one for each of the page.
 */
export const LOCALES = ["en-US", "fr-FR", "es-ES", "ar-MA", "ary-MA"];

/**
 * @description
 * What a test can be told about the page.
 */
type TOptions = {

  /**
   * @description
   * Whether the API is expected to fail, which browsers complain about.
   */
  isFailing: boolean;

  /**
   * @description
   * The address of another website the test makes up, which can be opened as well.
   */
  other: string;

  /**
   * @description
   * Fails when something goes wrong on the page, or when it talks to anyone but the website.
   */
  watch: void;
};

export const it = base.extend<TOptions>({
  isFailing: [false, { option: true }],
  other: ["", { option: true }],

  watch: [async ({ page, baseURL, isFailing, other }, use) => {
    const problems: string[] = [];

    page.on("pageerror", error => problems.push(error.message));
    page.on("console", (message) => {
      if (["error", "warning"].includes(message.type()) && !isFailing && !NOISE.test(message.text())) {
        problems.push(message.text());
      }
    });
    page.on("request", (request) => {
      const { origin, protocol } = new URL(request.url());

      if (protocol.startsWith("http") && ![baseURL, other].includes(origin)) {
        problems.push(`Asked ${request.url()}`);
      }
    });

    await use();
    expect(problems).toEqual([]);
  }, { auto: true }],
});

/**
 * @description
 * Looks for what gets in the way of whoever sees, hears or moves differently.
 *
 * @param page The page.
 * @param message What the page is about, when it is not the only one that is checked.
 * @returns A promise that resolves once the page was checked.
 */
export async function checkAccess(page: Page, message?: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();

  expect(violations.flatMap(({ id, nodes }) => nodes.map(({ target, failureSummary }) => `${id} ${target.join(" ")}: ${failureSummary}`)), message).toEqual([]);
}

/**
 * @description
 * Opens the website, and waits for everything on it.
 *
 * @param page The page.
 * @returns A promise that resolves once everything is there.
 */
export async function open(page: Page): Promise<void> {
  await page.goto("/");
  await load(page);
}

/**
 * @description
 * Makes another API answer in the place of the one that is running.
 *
 * @param page The page.
 * @param api The other one.
 * @returns A promise that resolves once it does.
 */
async function replaceApi(page: Page, api: FakeApi): Promise<void> {
  await page.route("**/api/v1/**", async (route) => {
    const response = await api.answer(new URL(route.request().url()));

    await route.fulfill({ status: response.status, contentType: "application/json", body: await response.text() });
  });
}

/**
 * @description
 * Checks that a view fits whatever it is shown on when it says the most: in every language, for the
 * city with the longest name, while a prayer is announced, before the next one and after the last.
 *
 * @param page The page.
 * @param view The view.
 * @param times Finds the times of the day on it.
 * @param sizes The sizes it is shown at.
 * @param measure Looks for what does not fit.
 * @returns A promise that resolves once everything was checked.
 */
export async function goThrough(page: Page, view: string, times: string, sizes: ReadonlyArray<readonly [width: number, height: number]>, measure: () => string[]): Promise<void> {
  let now = NOW;

  const api = new FakeApi(() => now);
  const city = toCity({ id: 310, name: "اكودال املشيل ميدلت" });

  api.on("timings", () => ({ city, timezone: "GMT", ...api.getTimes(api.today) }));
  await replaceApi(page, api);

  for (const locale of LOCALES) {
    for (const [hour, minute] of [[12, 31], [15, 21], [19, 1]]) {
      now = at(hour, minute);
      await page.clock.setFixedTime(now);
      await page.goto(`/?view=${view}&city=14&lang=${locale.split("-")[0]}`);
      await expect(page.locator(times)).toHaveCount(6);

      const about = `${locale}, ${hour}:${minute}`;

      await checkAccess(page, about);

      // Some systems draw the same font a little wider.
      await page.evaluate(() => {
        document.documentElement.style.letterSpacing = ".02em";
      });

      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await expect.poll(async () => page.evaluate(measure), { message: `${about}, ${width}×${height}` }).toEqual([]);
      }
    }
  }
}

/**
 * @description
 * Opens the website on another date, which the API that is running knows nothing about: another
 * one answers in its place.
 *
 * @param page The page.
 * @param time The time, in milliseconds since the Unix epoch.
 * @param months The months that are published by then.
 * @returns A promise that resolves once everything is there, with what moves on to a later time.
 */
export async function openAt(page: Page, time: number, months: Array<[year: number, month: number]>): Promise<(milliseconds: number) => Promise<void>> {
  const api = new FakeApi();

  api.drift = time - Date.now();
  api.months = months;

  await replaceApi(page, api);
  await page.clock.install({ time });
  await open(page);

  // The page would go by the clock of the API if it was left behind.
  return async (milliseconds) => {
    api.drift += milliseconds;
    await page.clock.fastForward(milliseconds);
  };
}

/**
 * @description
 * Opens the website on the third day of Ramadan, at noon, while only the times of its first
 * month are published.
 *
 * @param page The page.
 * @returns A promise that resolves once everything is there, with what moves on to a later time.
 */
export async function openDuringRamadan(page: Page): ReturnType<typeof openAt> {
  const forward = await openAt(page, at(12, 0, 49), [[2027, 1], [2027, 2]]);

  await expect(page.locator("#ramadan-table tbody tr")).toHaveCount(21);

  return forward;
}

/**
 * @description
 * Opens the website again, and waits for everything on it.
 *
 * @param page The page.
 * @returns A promise that resolves once everything is there.
 */
export async function reload(page: Page): Promise<void> {
  await page.reload();
  await load(page);
}

/**
 * @description
 * Waits for everything that is on the page.
 *
 * @param page The page.
 * @returns A promise that resolves once everything is there.
 */
export async function load(page: Page): Promise<void> {
  await expect(page.locator(".times li")).toHaveCount(6);
  await expect(page.locator("#month-table tbody tr").nth(27)).toBeAttached();
  await expect(page.locator("#events li")).toHaveCount(6);
  await expect(page.locator("#qibla-text")).toBeAttached();
  await expect(page.locator("#convert-result p")).toBeAttached();
}

/**
 * @description
 * Asks the API for something, from the address of the website.
 *
 * @param page The page.
 * @param path The path of the route.
 * @returns The result.
 */
export async function ask(page: Page, path: string) {
  return (await (await page.request.get(`/api/v1/${path}`)).json()).result;
}

/**
 * @description
 * Lists the times of a day in the order they come, which is the one the page shows them in.
 *
 * @param day The day, as the API gives it.
 * @param day.sunrise When the sun rises.
 * @param day.prayers When the prayers are.
 * @returns The times.
 */
export function timesOf({ sunrise, prayers }: { sunrise: string; prayers: Record<string, string> }): string[] {
  return [prayers.fajr, sunrise, prayers.dhuhr, prayers.asr, prayers.maghrib, prayers.isha];
}

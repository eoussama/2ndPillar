import type { Page } from "@playwright/test";
import { test as base, expect } from "@playwright/test";



export { expect };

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
   * Fails when something goes wrong on the page, or when it talks to anyone but the website.
   */
  watch: void;
};

export const it = base.extend<TOptions>({
  isFailing: [false, { option: true }],

  watch: [async ({ page, baseURL, isFailing }, use) => {
    const problems: string[] = [];

    page.on("pageerror", error => problems.push(error.message));
    page.on("console", (message) => {
      if (["error", "warning"].includes(message.type()) && !isFailing) {
        problems.push(message.text());
      }
    });
    page.on("request", (request) => {
      const { origin, protocol } = new URL(request.url());

      if (protocol.startsWith("http") && origin !== baseURL) {
        problems.push(`Asked ${request.url()}`);
      }
    });

    await use();
    expect(problems).toEqual([]);
  }, { auto: true }],
});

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

import type { Page } from "@playwright/test";
import { expect, it, load, open } from "../support/page";



/**
 * @description
 * Tells whether a page is dark, from the color behind it.
 *
 * @param page The page.
 * @returns Whether it is.
 */
async function isDark(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;

    context.fillStyle = [document.body, document.documentElement].map(element => getComputedStyle(element).backgroundColor).find(color => !/, 0\)$|transparent/.test(color)) ?? "white";
    context.fillRect(0, 0, 1, 1);

    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).every(channel => channel < 128);
  });
}

it.describe("theme", () => {
  it("should follow the browser", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await open(page);
    await expect.poll(async () => isDark(page)).toBe(true);

    await page.emulateMedia({ colorScheme: "light" });
    await expect.poll(async () => isDark(page)).toBe(false);
  });

  it("should be the one that is picked from the start the next time", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await open(page);
    await page.getByLabel("Theme", { exact: true }).selectOption("Dark");
    await expect.poll(async () => isDark(page)).toBe(true);

    // The theme the page has by the time there is something to show.
    await page.addInitScript(() => {
      new MutationObserver((_, observer) => {
        if (document.body) {
          observer.disconnect();
          sessionStorage.setItem("first-theme", String(document.documentElement.dataset.theme));
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await page.reload();
    await load(page);

    expect(await page.evaluate(() => sessionStorage.getItem("first-theme"))).toEqual("dark");
    expect(await isDark(page)).toBe(true);
    await expect(page.locator("meta[data-scheme=dark]")).toHaveAttribute("media", "all");
  });
});

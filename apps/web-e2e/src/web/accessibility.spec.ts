import type { Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { expect, it, open } from "../support/page";



const RULES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

/**
 * @description
 * Looks for what gets in the way of whoever sees, hears or moves differently.
 *
 * @param page The page.
 * @returns A promise that resolves once the page was checked.
 */
async function check(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();

  expect(violations.flatMap(({ id, nodes }) => nodes.map(({ target, failureSummary }) => `${id} ${target.join(" ")}: ${failureSummary}`))).toEqual([]);
}

/**
 * @description
 * Reveals everything, as if the page had been scrolled through.
 *
 * @param page The page.
 * @returns A promise that resolves once everything can be seen.
 */
async function reveal(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const part of document.querySelectorAll<HTMLElement>("section, footer")) {
      part.dataset.seen = "";
    }
  });
}

it.describe("accessibility", () => {
  for (const locale of ["en-US", "fr-FR", "es-ES", "ar-MA", "ary-MA"]) {
    for (const colorScheme of ["light", "dark"] as const) {
      it.describe(`in ${locale}, ${colorScheme}`, () => {
        it.use({ locale, colorScheme });

        it("should have nothing in the way", async ({ page }) => {
          await open(page);
          await reveal(page);
          await check(page);

          await page.setViewportSize({ width: 390, height: 844 });
          await check(page);

          await page.locator("#city-open").click();
          await expect(page.locator("#city-list li")).toHaveCount(4);
          await check(page);

          await page.locator("#city-search").fill("zzz");
          await expect(page.locator("#city-none")).not.toBeEmpty();
          await check(page);
        });
      });
    }
  }

  it.describe("when something fails", () => {
    it.use({ isFailing: true });

    it("should have nothing in the way either", async ({ page }) => {
      await page.route("**/api/v1/**", async route => route.abort());
      await page.goto("/");
      await expect(page.getByRole("alert")).toHaveCount(5);
      await reveal(page);
      await check(page);
    });
  });

  it("should be usable with a keyboard alone", async ({ page }) => {
    await open(page);
    await reveal(page);

    const stops: Array<{ name: string; top: number; isMarked: boolean; isSeen: boolean }> = [];

    for (;;) {
      await page.keyboard.press("Tab");

      const stop = await page.evaluate(() => {
        const element = document.activeElement;

        if (!element || element === document.body) {
          return null;
        }

        const { top, bottom } = element.getBoundingClientRect();
        const isMarked = [element, element.closest("label")].some((candidate) => {
          const style = candidate && getComputedStyle(candidate);

          return style && style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0;
        });

        return { name: element.id || element.textContent.trim(), top: Math.round(top + scrollY), isMarked, isSeen: bottom > 0 && top < innerHeight };
      });

      if (!stop) {
        break;
      }

      stops.push(stop);
      expect(stops.length).toBeLessThan(60);
    }

    expect(stops[0].name).toEqual("Skip to the prayer times");
    expect(stops.map(({ name }) => name)).toEqual(expect.arrayContaining([
      "language",
      "theme",
      "city-open",
      "feed-lang",
      "feed-alarm",
      "feed-sunrise",
      "feed-apple",
      "feed-google",
      "feed-copy",
      "month-pick",
      "year-pick",
      "month-print",
      "print-lang",
      "month-table",
      "from-gregorian",
      "convert-day",
      "convert-month",
      "convert-year",
      "api-example",
      "api-copy",
      "tip",
    ]));

    // Where the focus is can always be told, and it goes down the page.
    expect(stops.filter(({ isMarked, isSeen }) => !isMarked || !isSeen)).toEqual([]);
    expect(stops.filter(({ top }, index) => index > 0 && top < stops[index - 1].top - 60)).toEqual([]);
  });

  it("should keep the focus in the dialog", async ({ page }) => {
    await open(page);
    await page.locator("#city-open").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#city-list li")).toHaveCount(4);

    for (let count = 0; count < 12; count++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => document.activeElement === document.body || document.activeElement?.closest("dialog") !== null)).toBe(true);
    }
  });

  it("should stay still for who asks for it", async ({ page }) => {
    await open(page);
    await page.locator("#calendar").scrollIntoViewIfNeeded();
    await expect(page.locator("#calendar")).toHaveAttribute("data-seen");
    await page.getByLabel("Theme", { exact: true }).selectOption("Dark");

    // Whatever lasts long enough to be seen.
    expect(await page.evaluate(() => document.getAnimations().map((animation) => {
      const { target, pseudoElement } = animation.effect as KeyframeEffect;

      return { name: `${target?.tagName} ${target?.id}${pseudoElement ?? ""} ${(animation as CSSTransition).transitionProperty}`, duration: Number(animation.effect?.getTiming().duration) };
    }).filter(({ duration }) => duration > 1))).toEqual([]);
  });
});

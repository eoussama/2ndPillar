import type { Page } from "@playwright/test";
import { ask, expect, it, open } from "../support/page";



/**
 * @description
 * Enters a date.
 *
 * @param page The page.
 * @param year The year.
 * @param month The month, starting from 1.
 * @param day The day.
 * @returns A promise that resolves once the date is entered.
 */
async function enter(page: Page, year: number, month: number, day: number): Promise<void> {
  await page.locator("#convert-year").fill(String(year));
  await page.locator("#convert-year").blur();
  await page.locator("#convert-month").selectOption(String(month));
  await page.locator("#convert-day").selectOption(String(day));
}

it.describe("converter", () => {
  it("should start with the current date", async ({ page }) => {
    await open(page);

    const { hijri, gregorian } = await ask(page, "date");

    await expect(page.locator("#convert-day")).toHaveValue(String(gregorian.day.monthDay));
    await expect(page.locator("#convert-result p")).toHaveText(`${hijri.day.name.en} ${hijri.day.monthDay} ${hijri.month.name.en} ${hijri.year}`);
  });

  it("should convert a date there and back", async ({ page }) => {
    await open(page);
    await enter(page, 2024, 7, 7);
    await expect(page.locator("#convert-result p")).toHaveText("Sunday 1 Muharram 1446");

    await page.getByRole("radio", { name: "Hijri date" }).check();
    await expect(page.locator("#convert-year")).toHaveValue("1446");
    await expect(page.locator("#convert-month")).toHaveValue("1");
    await expect(page.locator("#convert-day")).toHaveValue("1");
    await expect(page.locator("#convert-result p")).toHaveText("Sunday 7 July 2024");

    await enter(page, 1446, 9, 1);
    await expect(page.locator("#convert-result p")).toHaveText(/^\S+ 1 March 2025$/);
  });

  it.describe("out of range", () => {
    it.use({ isFailing: true });

    it("should say so, and go on with the next date", async ({ page }) => {
      await open(page);
      await page.locator("#convert-year").fill("9999");
      await page.locator("#convert-year").blur();
      await expect(page.locator("#convert-result")).toHaveText("This date does not exist or is out of range.");

      await enter(page, 2024, 7, 7);
      await expect(page.locator("#convert-result p")).toHaveText("Sunday 1 Muharram 1446");
    });
  });
});

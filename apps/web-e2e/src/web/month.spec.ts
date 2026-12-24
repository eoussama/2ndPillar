import type { Page } from "@playwright/test";
import { ask, expect, it, open } from "../support/page";



/**
 * @description
 * Reads the times the table shows, a day after the other.
 *
 * @param page The page.
 * @returns The times.
 */
async function readTable(page: Page): Promise<string[][]> {
  const rows = await page.locator("#month-table tbody tr").all();

  return Promise.all(rows.map(async row => (await row.locator("td").allTextContents()).slice(1)));
}

/**
 * @description
 * Asks the API for the times of a month, a day after the other.
 *
 * @param page The page.
 * @param query The month.
 * @returns The times.
 */
async function askTable(page: Page, query = ""): Promise<string[][]> {
  const { days } = await ask(page, `timings/month?city=14${query}`);

  return days.map(({ sunrise, prayers }: { sunrise: string; prayers: Record<string, string> }) =>
    [prayers.fajr, sunrise, prayers.dhuhr, prayers.asr, prayers.maghrib, prayers.isha]);
}

it.describe("month", () => {
  it("should show the current one, and which day it is", async ({ page }) => {
    await open(page);

    const { date } = await ask(page, "timings?city=14");

    expect(await readTable(page)).toEqual(await askTable(page));
    await expect(page.locator("#month-table [aria-current=date]")).toHaveCount(1);
    await expect(page.locator("#month-table [aria-current=date]")).toContainText(String(date.gregorian.day.monthDay));
    await expect(page.locator("#month-pick")).toHaveValue(String(date.gregorian.month.number));
    await expect(page.locator("#year-pick")).toHaveValue(String(date.gregorian.year));
  });

  it("should turn from the first one there is to the last one", async ({ page }) => {
    await open(page);

    const months = await ask(page, "timings/months");
    const previous = page.getByRole("button", { name: "Previous month" });
    const next = page.getByRole("button", { name: "Next month" });
    const expectMonth = async ({ year, month }: { year: number; month: { number: number } }) => {
      await expect(page.locator("#month-pick")).toHaveValue(String(month.number));
      await expect(page.locator("#year-pick")).toHaveValue(String(year));
      await expect.poll(async () => readTable(page)).toEqual(await askTable(page, `&year=${year}&month=${month.number}`));
    };

    while (await previous.isEnabled()) {
      await previous.click();
    }

    await expectMonth(months[0]);

    for (const month of months.slice(1)) {
      await next.click();
      await expectMonth(month);
    }

    await expect(next).toBeDisabled();
    await page.locator("#year-pick").selectOption(String(months[0].year));
    await page.locator("#month-pick").selectOption(String(months[0].month.number));
    await expectMonth(months[0]);
    await expect(page.locator("#month-table [aria-current=date]")).toHaveCount(0);
  });

  it("should be printed on its own, in the language that is picked for it", async ({ page }) => {
    // What the page is like by the time the browser is told to print it.
    await page.addInitScript(() => {
      window.print = () => {
        document.documentElement.dataset.printed = document.querySelector("#month-table")?.getAttribute("dir") ?? "";
      };
    });
    await open(page);
    await page.getByLabel("Language of the printed page").selectOption({ label: "العربية" });
    await page.getByRole("button", { name: "Print" }).click();

    await expect(page.locator("html")).toHaveAttribute("data-printed", "rtl");
    await page.emulateMedia({ media: "print" });

    for (const part of ["#month-table", "#month-name"]) {
      await expect(page.locator(part)).toBeVisible();
    }

    for (const part of ["header", "#subscribe", "#calendar", "#qibla", "#support", "#month-previous", "#month-print"]) {
      await expect(page.locator(part)).toBeHidden();
    }

    await expect(page.locator("#month-table th").nth(2)).toHaveText("الفجر");

    // Everything is back as it was once it is done.
    await page.evaluate(() => dispatchEvent(new Event("afterprint")));
    await page.emulateMedia({ media: "screen" });
    await expect(page.locator("#month-table")).toHaveAttribute("dir", "ltr");
    await expect(page.locator("#month-table th").nth(2)).toHaveText("Fajr");
  });
});

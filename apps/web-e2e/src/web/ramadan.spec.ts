import { at } from "@2ndpillar/testing/fake-api";
import { expect, it, openAt, openDuringRamadan } from "../support/page";



it.describe("ramadan", () => {
  it("should tell when it starts, without the times that are not published", async ({ page }) => {
    await openAt(page, at(10, 30), [[2026, 11], [2026, 12]]);

    await expect(page.locator("#ramadan .summary")).toHaveText("Ramadan 1448 begins on Monday 8 February 2027, in 47 days.");
    await expect(page.locator("#ramadan table")).toHaveCount(0);
    await expect(page.locator("#fast")).toHaveCount(0);
  });

  it("should not be there for the rest of the year", async ({ page }) => {
    await openAt(page, at(10, 30, 80), [[2027, 3]]);

    await expect(page.locator("#ramadan")).toHaveCount(0);
  });

  it("should count down to the iftar, then to the end of the suhoor", async ({ page }) => {
    const forward = await openDuringRamadan(page);

    await expect(page.locator("#ramadan .summary")).toHaveText("Day 3 of Ramadan 1448.");
    await expect(page.locator("#fast")).toHaveText(/^Iftar in 5\shr (?:29|30)\smin 17:30$/);

    await forward(5.5 * 3_600_000);
    await expect(page.locator("#fast")).toHaveText(/^Suhoor ends in 12\shr (?:19|20)\smin 05:50$/);
  });

  it("should be printed on its own", async ({ page }) => {
    await page.addInitScript(() => {
      window.print = () => {
        document.documentElement.dataset.printed = document.querySelector("#ramadan thead th")?.textContent ?? "";
      };
    });
    await openDuringRamadan(page);
    await page.locator("#ramadan-print-lang").selectOption({ label: "Français" });
    await page.locator("#ramadan-print").click();

    await expect(page.locator("html")).toHaveAttribute("data-printed", "Jour");
    await page.emulateMedia({ media: "print" });

    for (const part of ["#ramadan-table", "#ramadan-name"]) {
      await expect(page.locator(part)).toBeVisible();
    }

    for (const part of ["header", "#today", "#subscribe", "#month", "#support", "#ramadan .summary", "#ramadan-print"]) {
      await expect(page.locator(part)).toBeHidden();
    }

    // The month is the one that is printed again afterwards.
    await page.evaluate(() => dispatchEvent(new Event("afterprint")));
    await expect(page.locator("#month-table")).toBeVisible();
    await expect(page.locator("#ramadan-table")).toBeHidden();
  });
});

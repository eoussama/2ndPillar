import type { Page } from "@playwright/test";
import { expect, it, open, reload } from "../support/page";



/**
 * @description
 * Reads the calendar a link leads to, the way a calendar app does.
 *
 * @param page The page.
 * @param link The link.
 * @returns The calendar.
 */
async function subscribe(page: Page, link: string): Promise<string> {
  const response = await page.request.get(link.replace("webcal:", "http:"));

  expect(response.headers()["content-type"]).toEqual("text/calendar; charset=utf-8");

  return response.text();
}

it.describe("subscribe", () => {
  it("should lead to a calendar with what was asked for", async ({ page }) => {
    await open(page);

    const apple = page.getByRole("link", { name: "Add to iPhone, iPad or Mac" });
    const plain = await subscribe(page, await apple.getAttribute("href") ?? "");

    expect(plain).toContain("Prayer times · Rabat");
    expect(plain).not.toContain("BEGIN:VALARM");

    await page.getByLabel("Language of the calendar").selectOption({ label: "Français" });
    await page.getByLabel("Reminder").selectOption({ label: "10 minutes before" });
    await page.getByLabel("Include the sunrise").check();

    const check = async () => {
      await expect(apple).toHaveAttribute("href", /^webcal:\/\/.+alarm=10&sunrise=true$/);

      const link = await apple.getAttribute("href") ?? "";
      const calendar = await subscribe(page, link);

      expect(calendar).toContain("Horaires de prière · Rabat");
      expect(calendar).toContain("TRIGGER:-PT10M");
      expect(calendar.split("BEGIN:VEVENT").length - 1).toEqual((plain.split("BEGIN:VEVENT").length - 1) * 6 / 5);

      // Google is given the same one.
      const google = new URL(await page.getByRole("link", { name: "Add to Google Calendar" }).getAttribute("href") ?? "");

      expect(google.origin).toEqual("https://calendar.google.com");
      expect(google.searchParams.get("cid")).toEqual(link);
    };

    // The language of the calendar follows the one of the page, it is not remembered.
    await check();
    await reload(page);
    await page.getByLabel("Language of the calendar").selectOption({ label: "Français" });
    await check();
  });

  it("should lead to a calendar with the prayers that were picked", async ({ page }) => {
    await open(page);

    const pick = (name: string) => page.getByRole("combobox", { name, exact: true });

    await expect(pick("Fajr")).toBeHidden();
    await page.getByText("Choose the prayers").click();

    await pick("Fajr").selectOption({ label: "30 minutes before" });

    for (const name of ["Dhuhr", "Asr", "Isha"]) {
      await pick(name).selectOption({ label: "Not in the calendar" });
    }

    const apple = page.getByRole("link", { name: "Add to iPhone, iPad or Mac" });

    await expect(apple).toHaveAttribute("href", /prayers=fajr%3A30%2Cmaghrib$/);

    const calendar = await subscribe(page, await apple.getAttribute("href") ?? "");
    const names = new Set(calendar.match(/(?<=^SUMMARY:).+(?=\r$)/gm));

    expect([...names]).toEqual(["Fajr", "Maghrib"]);
    expect(calendar.split("TRIGGER:-PT30M").length).toEqual(calendar.split("SUMMARY:Fajr").length);

    // They are still there the next time.
    await reload(page);
    await expect(pick("Fajr")).toHaveValue("30");
    await expect(pick("Isha")).toHaveValue("false");
  });

  it("should lead to the notable dates, and to the days to fast", async ({ page }) => {
    await open(page);
    expect(await subscribe(page, await page.locator("#events-apple").getAttribute("href") ?? "")).toContain("Ramadan");
    expect(await subscribe(page, await page.locator("#fasting-apple").getAttribute("href") ?? "")).toContain("Fast of the white days");
  });

  it("should copy the link", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.clipboard.writeText = async (text) => {
        document.documentElement.dataset.copied = text;
      };
    });
    await open(page);
    await page.locator("#feed-copy").click();

    await expect(page.locator("#feed-copy + [role=status]")).toHaveText("Copied");

    const copied = await page.locator("html").getAttribute("data-copied") ?? "";

    expect(copied).toMatch(/^http:/);
    expect(await subscribe(page, copied)).toContain("BEGIN:VCALENDAR");
  });

  it("should show the link when the browser does not copy it", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.clipboard.writeText = async () => {
        throw new Error("Not allowed");
      };
    });
    await open(page);
    await page.locator("#feed-copy").click();

    await expect(page.getByText("Copy this:")).toBeVisible();
    await expect(page.locator("#feed-copy + [role=status] code")).toHaveText(/\/api\/v1\/ical\/timings\.ics\?city=1&/);
  });
});

import { expect, it, load, open } from "../support/page";



it.describe("link", () => {
  it("should open a city in a language, only for that visit", async ({ page }) => {
    await page.goto("/?city=58&lang=fr");
    await load(page);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Horaires de prière à Casablanca");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.locator("#feed-apple")).toHaveAttribute("href", /city=58&lang=fr/);

    // What is chosen on the way does not keep the city of someone else.
    await page.locator("#theme").selectOption("dark");
    await open(page);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prayer times in Tangier");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  it("should give way to the city that is chosen", async ({ page }) => {
    await page.goto("/?city=58&lang=en");
    await load(page);
    await page.locator("#city-open").click();
    await page.getByRole("button", { name: "Rabat" }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prayer times in Rabat");
    await expect(page).toHaveURL(/\/\?lang=en$/);
  });

  it("should be copied by who cannot share it from their device", async ({ page }) => {
    // Not every browser lets a test read what was copied.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", { value: undefined });
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text: string) => document.documentElement.setAttribute("data-copied", text) } });
      delete (Navigator.prototype as Partial<Navigator>).share;
    });
    await open(page);
    await page.getByRole("button", { name: "Share" }).click();

    await expect(page.locator("html")).toHaveAttribute("data-copied", /\/\?city=14&lang=en$/);
    await expect(page.locator("#share")).toHaveClass(/copied/);
  });

  it.describe("to a city that does not exist", () => {
    it.use({ isFailing: true });

    it("should show the one of the visitor", async ({ page }) => {
      await page.goto("/?city=99999");
      await load(page);

      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prayer times in Tangier");
      await expect(page).toHaveURL(/\/$/);
    });
  });
});

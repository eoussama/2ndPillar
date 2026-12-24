import { expect, it, load, open } from "../support/page";



const LANGUAGES = [
  { locale: "en-US", lang: "en", dir: "ltr", title: "Prayer times in Tangier" },
  { locale: "fr-MA", lang: "fr", dir: "ltr", title: "Tanger" },
  { locale: "es-ES", lang: "es", dir: "ltr", title: "Tánger" },
  { locale: "ar-MA", lang: "ar", dir: "rtl", title: "طنجة" },
  { locale: "ary-MA", lang: "ary", dir: "rtl", title: "طنجة" },
  // Not one of the page.
  { locale: "de-DE", lang: "en", dir: "ltr", title: "Prayer times in Tangier" },
];

it.describe("language", () => {
  for (const { locale, lang, dir, title } of LANGUAGES) {
    it.describe(`of a browser in ${locale}`, () => {
      it.use({ locale });

      it("should be the one of the page", async ({ page }) => {
        await open(page);

        await expect(page.locator("html")).toHaveAttribute("lang", lang);
        await expect(page.locator("html")).toHaveAttribute("dir", dir);
        await expect(page.locator("#language")).toHaveValue(lang);
        await expect(page.getByRole("heading", { level: 1 })).toContainText(title);
      });
    });
  }

  it("should be changed, then remembered", async ({ page }) => {
    await open(page);
    await page.getByLabel("Language", { exact: true }).selectOption({ label: "العربية" });

    for (const isReloaded of [false, true]) {
      if (isReloaded) {
        await page.reload();
        await load(page);
      }

      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page).toHaveTitle(/الصلاة/);
      await expect(page.locator(".times li").first()).toContainText("الفجر");

      // The calendar to subscribe to follows it.
      await expect(page.locator("#feed-apple")).toHaveAttribute("href", /[?&]lang=ar(?:&|$)/);
    }

    // The first prayer is on the side the page is read from.
    const [first, last] = [await page.locator("#month-table th").first().boundingBox(), await page.locator("#month-table th").nth(7).boundingBox()];

    expect(first?.x).toBeGreaterThan(last?.x ?? Infinity);
  });
});

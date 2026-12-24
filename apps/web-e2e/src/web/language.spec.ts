import { expect, it, open, reload } from "../support/page";



const LANGUAGES = [
  { locale: "en-US", lang: "en", dir: "ltr", title: "Prayer times in Rabat" },
  { locale: "fr-MA", lang: "fr", dir: "ltr", title: "Horaires de prière à Rabat" },
  { locale: "es-ES", lang: "es", dir: "ltr", title: "Horarios de oración en Rabat" },
  { locale: "ar-MA", lang: "ar", dir: "rtl", title: "مواقيت الصلاة في الرباط" },
  { locale: "ary-MA", lang: "ary", dir: "rtl", title: "أوقات الصلاة ف الرباط" },
  // Not one of the page.
  { locale: "de-DE", lang: "en", dir: "ltr", title: "Prayer times in Rabat" },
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
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      });
    });
  }

  it("should be changed, then remembered", async ({ page }) => {
    await open(page);
    await page.getByLabel("Language", { exact: true }).selectOption({ label: "العربية" });

    const check = async () => {
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page).toHaveTitle(/الصلاة/);
      await expect(page.locator(".times li").first()).toContainText("الفجر");

      // The calendar to subscribe to follows it.
      await expect(page.locator("#feed-apple")).toHaveAttribute("href", /[?&]lang=ar(?:&|$)/);
    };

    await check();
    await reload(page);
    await check();

    // The first prayer is on the side the page is read from.
    const [first, last] = [await page.locator("#month-table th").first().boundingBox(), await page.locator("#month-table th").nth(7).boundingBox()];

    expect(first?.x).toBeGreaterThan(last?.x ?? Infinity);
  });
});

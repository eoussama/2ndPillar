import { AxeBuilder } from "@axe-core/playwright";
import { expect, it, load } from "../support/page";



it.describe("the pages of the cities", () => {
  it("should open on their city, in their language", async ({ page }) => {
    await page.goto("/fr/casablanca/");
    await expect(page).toHaveTitle("Horaires de prière à Casablanca · The Second Pillar");
    await load(page);

    await expect(page).toHaveTitle("Horaires de prière à Casablanca · The Second Pillar");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Horaires de prière à Casablanca");
    await expect(page.locator(".brand img")).toHaveJSProperty("naturalWidth", 132);
    await expect(page.getByRole("link", { name: "Lire la documentation" })).toHaveAttribute("href", /:\d+\/docs\/$/);

    await page.locator("#city-open").click();
    await page.locator("#city-list button", { hasText: "Tanger" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Horaires de prière à Tanger");
    await expect(page).toHaveURL(/:\d+\/\?lang=fr$/);
  });

  it("should go with an image wherever their link is shared", async ({ page }) => {
    for (const path of ["/", "/ar/tangier/", "/en/tangier/", "/es/tanger/", "/fr/tanger/"]) {
      await page.goto(path);

      const read = async (property: string) => page.locator(`meta[property="${property}"]`).getAttribute("content");
      const address = new URL((await read("og:image"))!).pathname;

      // Some applications leave out what is over 300 kB.
      expect((await (await page.request.get(address)).body()).length).toBeLessThan(300_000);
      expect(await page.evaluate(async (address) => {
        const image = Object.assign(new Image(), { src: address });

        await image.decode();

        return [image.naturalWidth, image.naturalHeight].map(String);
      }, address)).toEqual([await read("og:image:width"), await read("og:image:height")]);
    }
  });

  it("should be reached from the list of the cities, in each language", async ({ page }) => {
    await page.goto("/");
    await load(page);
    await page.getByRole("link", { name: "All the cities" }).click();
    await expect(page).toHaveTitle(/^Prayer times in the cities of Morocco/);

    await page.getByRole("link", { name: "العربية" }).click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.getByRole("link", { name: "الرباط", exact: true }).click();
    await load(page);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("مواقيت الصلاة في الرباط");
  });

  it("should have nothing in the way in the list of the cities", async ({ page, isMobile }) => {
    for (const lang of ["ar", "fr"]) {
      await page.goto(`/${lang}/`);

      const { violations } = await new AxeBuilder({ page }).analyze();

      expect(violations.map(({ id, nodes }) => `${id} ${nodes.length}`)).toEqual([]);

      for (const width of isMobile ? [] : [320, 768, 1_280]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toEqual(0);
      }
    }
  });
});

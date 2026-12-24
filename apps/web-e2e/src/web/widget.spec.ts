import { AxeBuilder } from "@axe-core/playwright";
import { expect, it, LOCALES, open } from "../support/page";
import { PORT } from "../support/site";



/**
 * @description
 * The website of a mosque, which browsers tell apart from this one by its name.
 */
const MOSQUE = `http://localhost:${PORT}`;

/**
 * @description
 * Looks for what does not fit in the widget.
 *
 * @returns What does not.
 */
function measure(): string[] {
  const { clientHeight, clientWidth, scrollHeight, scrollWidth } = document.documentElement;
  const cut = [...document.querySelectorAll(".block li")].filter(line => line.scrollWidth > line.clientWidth).map(line => `${line.textContent} is cut`);

  return scrollHeight > clientHeight || scrollWidth > clientWidth ? [`${scrollWidth}×${scrollHeight} in ${clientWidth}×${clientHeight}`, ...cut] : cut;
}

it.describe("the widget", () => {
  it.describe("on another website", () => {
    it.use({ other: MOSQUE });

    it("should show the times it was copied for, whatever its visitors chose here", async ({ page, context, browserName }) => {
      // Chromium asks before a website shows something from the computer it is on.
      if (browserName === "chromium") {
        await context.grantPermissions(["local-network-access"]);
      }

      await open(page);
      await page.locator("#widget-theme").selectOption("dark");

      const code = await page.locator("#widget-code").textContent();

      await page.evaluate(() => localStorage.setItem("2ndpillar:preferences", JSON.stringify({ city: 1, lang: "fr", theme: "light" })));

      const before = await page.evaluate(() => ({ ...localStorage }));

      await page.route(`${MOSQUE}/`, async route => route.fulfill({ contentType: "text/html", body: `<!doctype html><html lang="en"><title>A mosque</title>${code}` }));
      await page.goto(MOSQUE);

      const widget = page.frameLocator("iframe");

      await expect(widget.locator(".place")).toHaveText("Tangier");
      await expect(widget.locator(".block li")).toHaveCount(6);
      await expect(widget.locator("html")).toHaveAttribute("data-theme", "dark");
      await expect(widget.getByRole("link", { name: "The Second Pillar" })).toHaveAttribute("href", /\/en\/tangier\/$/);

      await page.goto("/?view=widget&city=14&lang=en");
      await expect(page.locator(".block li")).toHaveCount(6);
      expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(before);
    });
  });

  it("should fit in the room it is given, in every language", async ({ page, browserName, isMobile }) => {
    it.skip(browserName !== "chromium" || isMobile, "The sizes are checked once");
    it.slow();

    for (const locale of LOCALES) {
      await page.goto(`/?view=widget&city=14&lang=${locale.split("-")[0]}`);
      await expect(page.locator(".block li")).toHaveCount(6);
      expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => `${id} ${nodes.map(({ target }) => target.join(" ")).join(", ")}`)).toEqual([]);

      for (const [width, height] of [[320, 430], [280, 430], [600, 430], [700, 190], [1200, 190]]) {
        await page.setViewportSize({ width, height });

        await expect.poll(async () => page.evaluate(measure), { message: `${locale}, ${width}×${height}` }).toEqual([]);
      }
    }
  });
});

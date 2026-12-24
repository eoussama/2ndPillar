import { AxeBuilder } from "@axe-core/playwright";
import { expect, it, LOCALES, open } from "../support/page";



/**
 * @description
 * A TV, a taller computer, a TV that stands up, a tablet and a phone.
 */
const SIZES = [[1920, 1080], [1280, 720], [1280, 1024], [1080, 1920], [820, 1180], [390, 844], [844, 390]] as const;

/**
 * @description
 * Looks for what does not fit on the screen.
 *
 * @returns What does not.
 */
function measure(): string[] {
  const { clientHeight, clientWidth, scrollHeight, scrollWidth } = document.documentElement;
  const boxes = [...document.querySelectorAll(".top h1, .top .date, .clock, .headline, .prayers li")].map(element => ({ name: element.className || element.tagName, box: element.getBoundingClientRect() }));
  const problems = scrollHeight > clientHeight || scrollWidth > clientWidth ? [`${scrollWidth}×${scrollHeight} in ${clientWidth}×${clientHeight}`] : [];

  for (const [index, { name, box }] of boxes.entries()) {
    for (const other of boxes.slice(index + 1)) {
      if (Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left) > 1 && Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top) > 1) {
        problems.push(`${name} covers ${other.name}`);
      }
    }
  }

  for (const text of document.querySelectorAll(".prayers :is(span, time)")) {
    if (text.scrollWidth > text.parentElement!.clientWidth) {
      problems.push(`${text.textContent} is cut`);
    }
  }

  return problems;
}

it.describe("the screen of a mosque", () => {
  it("should be reached from the page, with its city and its language", async ({ page, isMobile }) => {
    await open(page);
    await page.getByRole("link", { name: "Open the screen" }).click();

    await expect(page).toHaveURL(/\?view=screen&city=14&lang=en$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prayer times in Tangier");
    await expect(page.locator(".prayers li")).toHaveCount(6);
    await expect(page.locator(".clock")).toHaveText(/^\d\d:\d\d:\d\d$/);
    await expect(page.locator(".headline")).toHaveText(/ in \d|^It is time for /);

    // Nothing but the times is left once nobody is there.
    const controls = page.locator(".controls");

    await expect(controls).toHaveCSS("opacity", "0", { timeout: 10_000 });

    if (!isMobile) {
      await page.mouse.move(200, 200);
      await expect(controls).toHaveCSS("opacity", "1");
    }

    await page.getByRole("link", { name: "Back to the website" }).focus();
    await expect(controls).toHaveCSS("opacity", "1");
    await page.keyboard.press("Enter");
    await expect(page.locator(".times li")).toHaveCount(6);
  });

  it("should fit whatever it is shown on, in every language", async ({ page, browserName, isMobile }) => {
    it.skip(browserName !== "chromium" || isMobile, "The sizes are checked once");
    it.slow();

    for (const locale of LOCALES) {
      await page.goto(`/?view=screen&city=14&lang=${locale.split("-")[0]}`);
      await expect(page.locator(".prayers li")).toHaveCount(6);
      expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => `${id} ${nodes.map(({ target }) => target.join(" ")).join(", ")}`)).toEqual([]);

      for (const [width, height] of SIZES) {
        await page.setViewportSize({ width, height });

        await expect.poll(async () => page.evaluate(measure), { message: `${locale}, ${width}×${height}` }).toEqual([]);
      }
    }
  });
});

import type { Page } from "@playwright/test";
import { expect, it, LOCALES, open, openDuringRamadan } from "../support/page";



/**
 * @description
 * From a small phone to a large screen, on both sides of where the page changes. The smallest
 * one is also what is left of a computer's once the page is made four times as big.
 */
const SIZES = [[320, 568], [390, 844], [568, 320], [768, 1_024], [769, 1_024], [844, 390], [960, 700], [961, 700], [1_280, 860], [1_920, 1_080]] as const;

/**
 * @description
 * How the page is read: as it is, and with the spacing the guidelines on accessibility
 * ask to put up with.
 */
const STYLES = {
  "as it is": "",
  "with a spaced out text": "*:not(svg *) { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important }",
};

/**
 * @description
 * Looks for what does not fit on the page.
 *
 * @returns What does not.
 */
function measure(): string[] {
  const problems = new Set<string>();
  const root = document.querySelector("dialog[open]") ?? document.body;
  const { clientWidth, scrollWidth } = document.documentElement;
  const name = (element: Element) => element.id ? `#${element.id}` : `${element.parentElement?.closest("[id]:not(#app)")?.id ?? ""} ${element.tagName.toLowerCase()} ${element.classList.value}`;

  const isShown = (element: Element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    && !element.closest(".unseen, .skip, [aria-hidden=true], svg, dialog:not([open])");

  if (scrollWidth > clientWidth) {
    problems.add(`The page is ${scrollWidth - clientWidth}px too wide`);
  }

  const elements = [...root.querySelectorAll("*")].filter(isShown);

  for (const element of elements) {
    const { left, right, width } = element.getBoundingClientRect();
    const hasText = [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());

    if (width > 0 && hasText && element.tagName !== "OPTION" && !element.closest(".scroll") && (left < -1 || right > clientWidth + 1)) {
      problems.add(`${name(element)} sticks out of the screen`);
    }

    if (element.matches("select, .button, .pill, .segments label, .now-time") && element.scrollWidth > element.clientWidth + 1) {
      problems.add(`${name(element)} is cut`);
    }
  }

  const controls = elements.filter(element => element.matches("a, button, select, input:not([type=radio])"));

  for (const [index, control] of controls.entries()) {
    const box = control.getBoundingClientRect();

    // Links within a text are as big as it is.
    if ((box.width < 24 || box.height < 24) && !control.closest(".links")) {
      problems.add(`${name(control)} is too small to be touched (${Math.round(box.width)}×${Math.round(box.height)})`);
    }

    // A link that goes on the next line takes several of them.
    for (const other of controls.slice(index + 1)) {
      const isCovered = [...control.getClientRects()].some(one => [...other.getClientRects()].some(two =>
        Math.min(one.right, two.right) - Math.max(one.left, two.left) > 1 && Math.min(one.bottom, two.bottom) - Math.max(one.top, two.top) > 1));

      if (isCovered) {
        problems.add(`${name(control)} covers ${name(other)}`);
      }
    }
  }

  return [...problems];
}

/**
 * @description
 * Checks that everything fits on every screen, going on with the next one when it does not.
 *
 * @param page The page.
 * @param name What is being looked at.
 * @returns A promise that resolves once every screen was checked.
 */
async function checkSizes(page: Page, name: string): Promise<void> {
  const check = expect.configure({ soft: true });

  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });

    // What depends on the width of the window may only follow on the next frame.
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });

    await check.poll(async () => page.evaluate(measure), { message: `${name}, ${width}×${height}` }).toEqual([]);
  }
}

it.describe("responsive", () => {
  for (const locale of LOCALES) {
    it.describe(`in ${locale}`, () => {
      it.use({ locale });

      for (const [style, content] of Object.entries(STYLES)) {
        it(`should fit every screen ${style}`, async ({ page }) => {
          await open(page);
          await page.locator("#feed-prayers summary").click();

          // The policy of the page does not allow a style that is not its own, a sheet of the document is.
          await page.evaluate((css) => {
            const sheet = new CSSStyleSheet();

            sheet.replaceSync(css);
            document.adoptedStyleSheets = [sheet];
          }, content);

          await checkSizes(page, "The page");

          await page.locator("#city-open").click();
          await expect(page.locator("#city-list li")).toHaveCount(4);
          await checkSizes(page, "The list of cities");
        });
      }

      it("should fit every screen during Ramadan", async ({ page }) => {
        await openDuringRamadan(page);
        await checkSizes(page, "The page during Ramadan");
      });
    });
  }
});

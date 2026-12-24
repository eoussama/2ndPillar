import type { Page } from "@playwright/test";
import { expect, it, open } from "../support/page";



/**
 * @description
 * Holds the phone another way, which the browsers under test have no sensor to tell.
 *
 * @param page The page.
 * @param heading Where its top is heading, in degrees clockwise from the north.
 * @returns A promise that resolves once the page knows.
 */
async function hold(page: Page, heading: number): Promise<void> {
  await page.evaluate((heading) => {
    dispatchEvent(Object.assign(new Event("deviceorientationabsolute"), { absolute: true, alpha: (360 - heading) % 360 }));
  }, heading);
}

it.describe("compass", () => {
  it("should point to the Qibla from the way the phone is held", async ({ page, isMobile }) => {
    // Chromium refuses to tell while it is under test, and an iPhone there is a wide screen on its side.
    await page.addInitScript(() => {
      globalThis.DeviceOrientationEvent = class extends Event {} as unknown as typeof DeviceOrientationEvent;
      Object.defineProperty(ScreenOrientation.prototype, "angle", { value: 0 });
    });
    await open(page);

    const toggle = page.locator("#compass-toggle");
    const status = page.locator(".guide").getByRole("status");

    if (!isMobile) {
      await expect(toggle).toHaveCount(0);

      return;
    }

    // The Kaaba is at 94.6° from Rabat.
    await toggle.click();
    await hold(page, 5);
    await expect(status).toHaveText("Turn to the right");
    await expect(page.locator(".guide .lead")).toHaveText("90°");

    // The Kaaba is at the top once the phone points to it.
    await hold(page, 95);
    await expect(status).toHaveText("You are facing the Qibla");
    await expect.poll(async () => {
      const [compass, kaaba] = await Promise.all(["#compass", "#compass .kaaba"].map(async part => page.locator(part).boundingBox()));

      return kaaba && compass && {
        aside: Math.round((kaaba.x + kaaba.width / 2 - compass.x - compass.width / 2) / 4),
        isAbove: kaaba.y + kaaba.height < compass.y + compass.height / 2,
      };
    }).toEqual({ aside: expect.closeTo(0, 0), isAbove: true });

    await toggle.click();
    await expect(status).toBeEmpty();
  });
});

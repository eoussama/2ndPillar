import { ask, expect, it, open } from "../support/page";



it.describe("page", () => {
  it("should show the prayer times of the day", async ({ page }) => {
    await open(page);

    const { sunrise, prayers } = await ask(page, "timings?city=14");
    const next = await ask(page, "timings/next?city=14");

    await expect(page).toHaveTitle("Prayer times in Morocco · The Second Pillar");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prayer times in Tangier");
    await expect(page.locator(".times time")).toHaveText([prayers.fajr, sunrise, prayers.dhuhr, prayers.asr, prayers.maghrib, prayers.isha]);
    await expect(page.locator(".headline strong")).toHaveText(next.name.en);
    await expect(page.locator(".headline span")).toHaveText(/^in \d+\s(?:hr|min|sec)/);
  });

  it("should tell the time of Morocco, second after second", async ({ page }) => {
    await open(page);

    const clock = page.locator("#now time");
    const [time] = await clock.allTextContents();
    const [hours, minutes, seconds] = time.split(":").map(Number);
    const now = new Date();
    const distance = Math.abs(hours * 3_600 + minutes * 60 + seconds - (now.getUTCHours() * 3_600 + now.getUTCMinutes() * 60 + now.getUTCSeconds()));

    // Midnight may have gone by.
    expect(Math.min(distance, 86_400 - distance)).toBeLessThan(10);
    await expect(clock).not.toHaveText(time);
  });

  it("should tell where the Kaaba is and what is coming up", async ({ page }) => {
    await open(page);

    const events = [...await ask(page, "date/events")].filter(({ daysLeft }) => daysLeft >= 0);

    await expect(page.locator("#qibla-text")).toHaveText("97.2° clockwise from the true north in Tangier, 4,684 km away from the Kaaba.");
    await expect(page.locator("#events strong").first()).toHaveText((events[0] ?? await ask(page, "date/events?year=1449").then(([first]) => first)).name.en);
  });

  it("should lead to the documentation, the source code and the support", async ({ page }) => {
    await open(page);

    await expect(page.getByRole("link", { name: "Read the documentation" })).toHaveAttribute("href", "./docs/");
    await expect(page.getByRole("link", { name: "Browse the source code" })).toHaveAttribute("href", "https://github.com/eoussama/2ndPillar");
    await expect(page.getByRole("link", { name: "Support the project" })).toHaveAttribute("href", "https://to.ouss.es/tip");

    const example = await page.locator("#api-example").getAttribute("href");

    expect((await page.request.get(example ?? "")).status()).toEqual(200);
  });

  it("should skip to the prayer times", async ({ page }) => {
    await open(page);

    const skip = page.getByRole("link", { name: "Skip to the prayer times" });

    await skip.focus();
    await expect(skip).toBeInViewport();
    await skip.press("Enter");
    await expect(page).toHaveURL(/#today$/);
  });

  it.describe("with animations", () => {
    it.use({ contextOptions: { reducedMotion: "no-preference" } });

    it("should reveal each part once it is scrolled to", async ({ page }) => {
      await open(page);

      const content = page.locator("#support .content > *").first();

      await expect(content).toHaveCSS("opacity", "0");
      await page.locator("#support").scrollIntoViewIfNeeded();
      await expect(content).toHaveCSS("opacity", "1");
    });
  });
});

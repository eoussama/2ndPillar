import { expect, it, load, open } from "../support/page";



it.describe("offline", () => {
  it.use({ serviceWorkers: "allow", isFailing: true });

  it("should open without a connection, with the times it had", async ({ page, context, browserName }) => {
    await open(page);

    const times = await page.locator(".times time").allTextContents();

    // The files of the website are there by then.
    await page.evaluate(async () => navigator.serviceWorker.ready);
    await context.setOffline(true);
    await page.goto("/?lang=fr");
    await load(page);

    await expect(page.locator("#kept")).toBeVisible();
    await expect(page.locator(".times time")).toHaveText(times);
    await expect(page.locator(".headline strong")).not.toBeEmpty();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Horaires de prière à Rabat");
    await expect(page.getByRole("alert")).toHaveCount(0);

    // The page of a city is there once it was visited, the first one stands for the others.
    await context.setOffline(false);
    await page.goto("/fr/tanger/");
    await load(page);
    await context.setOffline(true);
    await page.goto("/fr/tanger/");
    await load(page);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Horaires de prière à Tanger");

    // Playwright only takes the connection away from the page in Firefox, not from its worker.
    if (browserName !== "firefox") {
      await page.goto("/es/agadir/");
      await load(page);
      await expect(page).toHaveURL(/:\d+\/$/);
    }

    await context.setOffline(false);
    await page.reload();
    await load(page);
    await expect(page.locator("#kept")).toHaveCount(0);
  });

  it("should keep the screen of a mosque going, even though it is the only thing that was opened", async ({ page, context }) => {
    const address = "/?view=screen&city=14&lang=en";
    const month = page.waitForResponse(/timings\/month\?/);

    await page.goto(address);
    await expect(page.locator(".prayers li")).toHaveCount(6);
    await month;
    await page.evaluate(async () => navigator.serviceWorker.ready);

    const times = await page.locator(".prayers time").allTextContents();

    await context.setOffline(true);
    await page.goto(address);
    await expect(page.locator("#kept")).toBeVisible();
    await expect(page.locator(".prayers time")).toHaveText(times);
  });

  it("should be installed under its own name", async ({ page, request }) => {
    await open(page);

    const address = await page.locator("link[rel=manifest]").evaluate((link: HTMLLinkElement) => link.href);
    const { icons, name, start_url } = await (await request.get(address)).json();

    expect(name).toEqual("The Second Pillar");
    expect(new URL(start_url, address).pathname).toEqual("/");

    for (const { src, type } of icons) {
      expect((await request.get(new URL(src, address).href)).headers()["content-type"]).toEqual(type);
    }
  });
});

import { expect, it, load } from "../support/page";



it.describe("outage", () => {
  it.use({ isFailing: true });

  it("should be told, and be over once the API is back", async ({ page }) => {
    await page.route("**/api/v1/**", async route => route.fulfill({ status: 502, body: "Bad gateway" }));
    await page.goto("/");

    const failures = page.getByRole("alert").filter({ hasText: "This could not be loaded." });

    await expect(failures).toHaveCount(5);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Prayer times in");

    await page.unroute("**/api/v1/**");

    while (await failures.count() > 0) {
      const count = await failures.count();

      await failures.first().getByRole("button", { name: "Try again" }).click();
      await expect.poll(async () => failures.count()).toBeLessThan(count);
    }

    await load(page);
  });

  it("should not take what works down with it", async ({ page }) => {
    await page.route("**/api/v1/qibla**", async route => route.abort());
    await page.goto("/");

    await expect(page.locator(".times li")).toHaveCount(6);
    await expect(page.locator("#qibla").getByRole("alert")).toContainText("This could not be loaded.");
    await expect(page.getByRole("alert")).toHaveCount(1);
  });
});

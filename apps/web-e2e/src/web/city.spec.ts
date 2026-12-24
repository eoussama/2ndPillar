import { ask, expect, it, load, open, reload } from "../support/page";



const CASABLANCA = { latitude: 33.59, longitude: -7.62 };

it.describe("city", () => {
  it("should be searched for, then remembered", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Rabat" }).click();

    const dialog = page.getByRole("dialog", { name: "Choose your city" });
    const search = dialog.getByRole("searchbox");

    await expect(search).toBeFocused();
    await expect(dialog.getByRole("listitem")).toHaveText(["Casablanca", "Rabat", "Tahla", "Tangier"]);
    await search.fill("الدار");
    await expect(dialog.getByRole("listitem")).toHaveText(["Casablanca"]);
    await search.press("Enter");
    await expect(dialog).toBeHidden();

    const check = async () => {
      const { sunrise } = await ask(page, "timings?city=58");

      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prayer times in Casablanca");
      await expect(page.locator(".times .sunrise time")).toHaveText(sunrise);
      await expect(page.locator("#qibla-text")).toContainText("Casablanca");
      await expect(page.locator("#feed-apple")).toHaveAttribute("href", /[?&]city=58(?:&|$)/);
      await expect(page.locator("#api-example")).toHaveAttribute("href", /city=58$/);
    };

    await check();
    await reload(page);
    await check();
  });

  it("should stay the same when the dialog is closed", async ({ page }) => {
    await open(page);

    const button = page.locator("#city-open");
    const dialog = page.getByRole("dialog");

    await button.click();
    await dialog.getByRole("searchbox").fill("atlantis");
    await expect(dialog.getByText("No city goes by that name.")).toBeVisible();
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await expect(button).toHaveText("Rabat");

    // What was searched for is forgotten. A click does not give the focus to a button in Safari.
    await button.press("Enter");
    await expect(dialog.getByRole("listitem")).toHaveCount(4);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
  });

  it.describe("near the visitor", () => {
    it.use({ geolocation: CASABLANCA, permissions: ["geolocation"] });

    it("should be found without telling anyone where they are", async ({ page }) => {
      const asked: string[] = [];

      page.on("request", request => asked.push(request.url()));
      await open(page);
      await page.locator("#city-open").click();
      await page.getByRole("button", { name: "Find the city nearest to me" }).click();

      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prayer times in Casablanca");
      await load(page);
      expect(asked.filter(url => /[?&](?:lat|lng|near)=|33\.5/.test(url))).toEqual([]);
    });

    it("should be offered until there is one, then remembered", async ({ page }) => {
      const button = page.getByRole("button", { name: "Use my location" });
      const title = page.getByRole("heading", { level: 1 });

      await open(page);
      await expect(title).toHaveText("Prayer times in Rabat");

      // Picking something else says nothing about the city.
      await page.locator("#theme").selectOption("dark");
      await reload(page);
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

      await button.focus();
      await page.keyboard.press("Enter");
      await expect(title).toHaveText("Prayer times in Casablanca");
      await expect(button).toBeHidden();
      await expect(page.locator("#city-open")).toBeFocused();

      await reload(page);
      await expect(title).toHaveText("Prayer times in Casablanca");
      await expect(button).toBeHidden();
    });
  });

  it("should still be searched for by who does not share their position", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = (_, fail) => fail?.({ code: 1, message: "" } as GeolocationPositionError);
    });
    await open(page);
    await page.getByRole("button", { name: "Use my location" }).click();
    await expect(page.locator(".locate").getByText("Your position could not be found. Search for your city instead.")).toBeVisible();

    await page.locator("#city-open").click();
    await page.getByRole("button", { name: "Find the city nearest to me" }).click();

    await expect(page.locator(".near").getByText("Your position could not be found. Search for your city instead.")).toBeVisible();
    await page.getByRole("button", { name: "Tangier" }).click();
    await expect(page.locator("#city-open")).toHaveText("Tangier");
  });
});

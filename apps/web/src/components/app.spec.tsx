import { preferences, setPreferences } from "../preferences";
import { browser, click, enter, FakeApi, find, mount, read, settle, visit } from "../testing";
import { App } from "./app";



describe("app", () => {
  const root = document.documentElement;
  const media = () => [...document.querySelectorAll<HTMLMetaElement>("meta[data-scheme]")].map(({ media }) => media);

  beforeEach(async () => {
    document.head.innerHTML = "<meta name=\"theme-color\" data-scheme=\"light\"><meta name=\"theme-color\" data-scheme=\"dark\">";
    new FakeApi().install();
    await mount(() => <App />);
  });

  it("should show every part of the page", () => {
    expect(read("main > section h1, main > section h2:not(dialog *)")).toEqual([
      "Prayer times in Tangier",
      "Ramadan",
      "In your calendar",
      "The month",
      "Hijri dates",
      "Qibla",
      "Mosques and websites",
      "For developers",
      "Support",
    ]);
  });

  it("should have its footer revealed as well", () => {
    browser.scrollTo(find("footer"));

    expect(find("footer").dataset.seen).toEqual("");
  });

  it("should keep the time going", async () => {
    await settle(2_000);

    expect(read("#now time")).toEqual(["10:30:02"]);
  });

  it("should be written in the language that is picked", async () => {
    expect([root.lang, root.dir, document.title]).toEqual(["en", "ltr", "Prayer times in Morocco · The Second Pillar"]);
    expect(read("#language option")).toEqual(["العربية", "الدارجة", "English", "Español", "Français"]);

    await enter("#language", "ary");
    expect([root.lang, root.dir]).toEqual(["ary", "rtl"]);
    expect(document.title).not.toContain("Prayer");
    expect(preferences().lang).toEqual("ary");
  });

  it("should be in the theme that is picked, along with the browser", async () => {
    expect(root.dataset.theme).toEqual("auto");
    expect(media()).toEqual(["(prefers-color-scheme: light)", "(prefers-color-scheme: dark)"]);

    await enter("#theme", "dark");
    expect(root.dataset.theme).toEqual("dark");
    expect(media()).toEqual(["not all", "all"]);
    expect(preferences().theme).toEqual("dark");

    await enter("#theme", "light");
    expect(media()).toEqual(["all", "not all"]);

    // Not something the list has.
    find("#theme option").setAttribute("value", "blue");
    await enter("#theme", "blue");
    expect(preferences().theme).toEqual("light");
  });

  it("should show how to use the API, for the city that is picked", async () => {
    const address = "https://2ndpillar.example.com/api/v1/timings/next?city=";

    expect(read("#api-example")).toEqual([`GET ${address}14`]);
    expect(find("#api-example").getAttribute("href")).toEqual(`${address}14`);

    await click("#city-open");
    await click("#city-list li:nth-child(2) button");
    expect(read("#api-example")).toEqual([`GET ${address}1`]);
  });

  it("should load Ramadan and the following month for the city that is picked", async () => {
    const api = new FakeApi().install();

    api.months = [[2026, 12], [2027, 1], [2027, 2]];
    setPreferences({ city: 1 });
    await settle();

    expect(api.requests).toEqual(expect.arrayContaining(["timings/month?city=1&year=2027&month=1", "timings/month?city=1&year=2027&month=2"]));
  });

  it("should go back to the city of the visitor when the one of a link does not exist", async () => {
    visit("/?city=77&lang=fr");
    vi.resetModules();

    const { App } = await import("./app");
    const { FakeApi, mount } = await import("../testing");
    const api = new FakeApi().install();
    const root = await mount(() => <App />);

    expect(api.requests.filter(request => request.startsWith("timings?"))).toEqual(["timings?city=77", "timings?city=1"]);
    expect(read("h1", root)).toEqual(["Horaires de prière à Rabat"]);
    expect(location.search).toEqual("?lang=fr");
  });

  it.each([0, 500])("should not give up on the city of a link when the API is out of reach (%i)", async (status) => {
    visit("/?city=58");
    vi.resetModules();

    const { App } = await import("./app");
    const { FakeApi, mount } = await import("../testing");
    const api = new FakeApi().install();

    // The times of the day would come from the ones of the month.
    ["timings", "timings/month"].forEach(path => api.refuse(path, status));

    const root = await mount(() => <App />);

    expect(read("#today [role=alert]", root)).toEqual(["This could not be loaded. Try again"]);
    expect(api.requests).not.toContain("timings?city=1");
    expect(api.requests).not.toContain("timings/cities");
    expect(location.search).toEqual("?city=58");
  });

  it("should be about the city of the page, and about the country once it is left", async () => {
    visit("/fr/tanger/", { city: "14", lang: "fr" });
    document.title = "Written by the build";
    vi.stubEnv("PROD", true);
    vi.resetModules();

    const { App } = await import("./app");
    const { FakeApi, mount, settle } = await import("../testing");
    const { setPreferences } = await import("../preferences");
    const release = new FakeApi().install().hold("timings");
    const root = await mount(() => <App />);

    expect(document.title).toEqual("Written by the build");

    release();
    await settle();
    expect(document.title).toEqual("Horaires de prière à Tanger · The Second Pillar");
    expect([".brand", "#cities"].map(selector => root.querySelector(selector)?.getAttribute("href"))).toEqual(["https://2ndpillar.example.com/", "https://2ndpillar.example.com/fr/"]);

    setPreferences({ city: 1 });
    await settle();
    expect(document.title).toEqual("Horaires de prière au Maroc · The Second Pillar");
    expect(location.href).toEqual("https://2ndpillar.example.com/?lang=fr");
  });

  it("should offer to install it, or tell how to", async () => {
    const event = Object.assign(new Event("beforeinstallprompt"), { prompt: vi.fn(async () => {}) });

    expect(read("#install")).toEqual([]);

    dispatchEvent(event);
    await settle();
    expect(read("#install")).toEqual(["This page also opens from your home screen, even without a connection. Install it"]);

    await click("#install button");
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(read("#install")).toEqual([]);

    vi.stubGlobal("navigator", { standalone: false });
    await mount(() => <App />);
    expect(read("#install")).toEqual([expect.stringContaining("Tap the share button")]);
  });

  it("should link to the support", () => {
    expect(find("#support-link").getAttribute("href")).toEqual("#support");
    expect(find("#tip").getAttribute("href")).toEqual("https://to.ouss.es/tip");
  });
});

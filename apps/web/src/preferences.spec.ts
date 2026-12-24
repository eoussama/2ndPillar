import { visit } from "./testing";



describe("preferences", () => {
  const KEY = "2ndpillar:preferences";
  const defaults = { lang: "en", city: 1, alarm: null, prayers: {}, sunrise: false, theme: "auto" };

  const load = async (stored?: unknown) => {
    vi.resetModules();

    if (stored !== undefined) {
      localStorage.setItem(KEY, typeof stored === "string" ? stored : JSON.stringify(stored));
    }

    const { flush } = await import("solid-js");
    const { hasCity, leaveLink, linked, preferences, setPreferences } = await import("./preferences");

    return {
      hasCity,
      linked,
      preferences,
      leaveLink: (names: string[]) => {
        leaveLink(names);
        flush();
      },
      setPreferences: (changes: Parameters<typeof setPreferences>[0]) => {
        setPreferences(changes);
        flush();
      },
    };
  };

  it("should start with Rabat, in the language of the browser", async () => {
    expect((await load()).preferences()).toEqual(defaults);

    vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr-MA", "ar"]);
    expect((await load()).preferences()).toEqual({ ...defaults, lang: "fr" });
  });

  it("should remember what was chosen", async () => {
    const chosen = { lang: "ary", city: 58, alarm: 0, prayers: { fajr: 30, asr: null, isha: false }, sunrise: true, theme: "dark" };

    expect((await load(chosen)).preferences()).toEqual(chosen);
  });

  it("should save every choice, along with the others", async () => {
    const { preferences, setPreferences } = await load();

    setPreferences({ city: 14 });
    setPreferences({ theme: "light" });

    expect(preferences()).toEqual({ ...defaults, city: 14, theme: "light" });
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({ ...defaults, city: 14, theme: "light" });
  });

  it("should tell a city that was picked from the default one", async () => {
    const first = await load();

    expect(first.hasCity()).toBe(false);

    // Something else is, which does not make it the city of the visitor.
    first.setPreferences({ theme: "dark" });
    expect([first.preferences().city, first.hasCity()]).toEqual([1, false]);
    expect(JSON.parse(localStorage.getItem(KEY)!)).not.toHaveProperty("city");

    const second = await load();

    expect([second.preferences().theme, second.hasCity()]).toEqual(["dark", false]);

    // Even when it is the same one.
    second.setPreferences({ city: 1 });
    expect(second.hasCity()).toBe(true);
    expect((await load()).hasCity()).toBe(true);
  });

  describe("from a link", () => {
    const mine = { ...defaults, city: 14 };
    const stored = () => JSON.parse(localStorage.getItem(KEY) ?? "null");

    beforeEach(() => visit("/?city=58&lang=fr"));

    it("should go by what it asks for, without saving it", async () => {
      const { preferences, setPreferences } = await load(mine);

      expect(preferences()).toEqual({ ...defaults, city: 58, lang: "fr" });

      setPreferences({ theme: "dark" });
      expect(preferences()).toEqual({ ...defaults, city: 58, lang: "fr", theme: "dark" });
      expect(stored()).toEqual({ ...mine, theme: "dark" });
      expect(location.search).toEqual("?city=58&lang=fr");
    });

    it("should go by what is chosen from then on, and save it", async () => {
      const { preferences, setPreferences } = await load(mine);

      setPreferences({ city: 1 });
      expect(preferences()).toEqual({ ...defaults, city: 1, lang: "fr" });
      expect(stored()).toEqual({ ...defaults, city: 1 });
      expect(location.search).toEqual("?lang=fr");
    });

    it("should tell what it asks for", async () => {
      const { linked, leaveLink } = await load();

      expect(linked()).toEqual({ city: 58, lang: "fr" });
      leaveLink(["theme", "lang"]);
      expect(linked()).toEqual({ city: 58 });
    });

    it("should do without it", async () => {
      const { preferences, leaveLink } = await load(mine);

      leaveLink(["city"]);
      expect(preferences()).toEqual({ ...mine, lang: "fr" });
      expect(stored()).toEqual(mine);
      expect(location.search).toEqual("?lang=fr");
    });

    it("should be about its city, although nobody picked it", async () => {
      const { hasCity, leaveLink } = await load();

      expect(hasCity()).toBe(true);
      leaveLink(["city"]);
      expect(hasCity()).toBe(false);
    });
  });

  it("should not count on the website another one embeds", async () => {
    visit("/?view=widget&city=58");

    expect((await load({ ...defaults, city: 14, lang: "fr", theme: "dark" })).preferences()).toEqual({ ...defaults, city: 58 });
  });

  it.each([
    "{",
    "null",
    "[]",
    { lang: "de", city: "1", alarm: "5", prayers: { fajr: "5", asr: true, witr: 10 }, sunrise: "yes", theme: "blue" },
    { prayers: { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false } },
    { prayers: null },
    { lang: 1, city: 1.5, alarm: 0.5, prayers: "fajr", sunrise: 1, theme: null },
  ])("should not trip over %j", async (stored) => {
    expect((await load(stored)).preferences()).toEqual(defaults);
  });

  it("should do without the storage when the browser blocks it", async () => {
    vi.stubGlobal("localStorage", {
      getItem: () => { throw new DOMException("Denied", "SecurityError"); },
      setItem: () => { throw new DOMException("Denied", "SecurityError"); },
    });

    const { preferences, setPreferences } = await load();

    expect(preferences()).toEqual(defaults);
    setPreferences({ city: 14 });
    expect(preferences().city).toEqual(14);
  });
});

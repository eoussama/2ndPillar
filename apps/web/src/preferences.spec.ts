import { visit } from "./testing";



describe("preferences", () => {
  const KEY = "2ndpillar:preferences";
  const defaults = { lang: "en", city: 14, alarm: null, prayers: {}, sunrise: false, theme: "auto" };

  const load = async (stored?: unknown) => {
    vi.resetModules();

    if (stored !== undefined) {
      localStorage.setItem(KEY, typeof stored === "string" ? stored : JSON.stringify(stored));
    }

    const { flush } = await import("solid-js");
    const { leaveLink, linked, preferences, setPreferences } = await import("./preferences");

    return {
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

  it("should start with Tangier, in the language of the browser", async () => {
    expect((await load()).preferences()).toEqual(defaults);

    vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr-MA", "ar"]);
    expect((await load()).preferences()).toEqual({ ...defaults, lang: "fr" });
  });

  it("should remember what was chosen", async () => {
    const chosen = { lang: "ary", city: 1, alarm: 0, prayers: { fajr: 30, asr: null, isha: false }, sunrise: true, theme: "dark" };

    expect((await load(chosen)).preferences()).toEqual(chosen);
  });

  it("should save every choice, along with the others", async () => {
    const { preferences, setPreferences } = await load();

    setPreferences({ city: 1 });
    setPreferences({ theme: "light" });

    expect(preferences()).toEqual({ ...defaults, city: 1, theme: "light" });
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({ ...defaults, city: 1, theme: "light" });
  });

  describe("from a link", () => {
    const stored = () => JSON.parse(localStorage.getItem(KEY) ?? "null");

    beforeEach(() => visit("/?city=58&lang=fr"));

    it("should go by what it asks for, without saving it", async () => {
      const { preferences, setPreferences } = await load({ ...defaults, city: 1 });

      expect(preferences()).toEqual({ ...defaults, city: 58, lang: "fr" });

      setPreferences({ theme: "dark" });
      expect(preferences()).toEqual({ ...defaults, city: 58, lang: "fr", theme: "dark" });
      expect(stored()).toEqual({ ...defaults, city: 1, theme: "dark" });
      expect(location.search).toEqual("?city=58&lang=fr");
    });

    it("should go by what is chosen from then on, and save it", async () => {
      const { preferences, setPreferences } = await load({ ...defaults, city: 1 });

      setPreferences({ city: 14 });
      expect(preferences()).toEqual({ ...defaults, city: 14, lang: "fr" });
      expect(stored()).toEqual({ ...defaults, city: 14 });
      expect(location.search).toEqual("?lang=fr");
    });

    it("should tell what it asks for", async () => {
      const { linked, leaveLink } = await load();

      expect(linked()).toEqual({ city: 58, lang: "fr" });
      leaveLink(["theme", "lang"]);
      expect(linked()).toEqual({ city: 58 });
    });

    it("should do without it", async () => {
      const { preferences, leaveLink } = await load({ ...defaults, city: 1 });

      leaveLink(["city"]);
      expect(preferences()).toEqual({ ...defaults, city: 1, lang: "fr" });
      expect(stored()).toEqual({ ...defaults, city: 1 });
      expect(location.search).toEqual("?lang=fr");
    });
  });

  it("should not count on the website another one embeds", async () => {
    visit("/?view=widget&city=58");

    expect((await load({ ...defaults, city: 1, lang: "fr", theme: "dark" })).preferences()).toEqual({ ...defaults, city: 58 });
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
    setPreferences({ city: 1 });
    expect(preferences().city).toEqual(1);
  });
});

describe("preferences", () => {
  const KEY = "2ndpillar:preferences";
  const defaults = { lang: "en", city: 14, alarm: null, sunrise: false, theme: "auto" };

  const load = async (stored?: unknown) => {
    vi.resetModules();

    if (stored !== undefined) {
      localStorage.setItem(KEY, typeof stored === "string" ? stored : JSON.stringify(stored));
    }

    const { flush } = await import("solid-js");
    const { preferences, setPreferences } = await import("./preferences");

    return {
      preferences,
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
    const chosen = { lang: "ary", city: 1, alarm: 0, sunrise: true, theme: "dark" };

    expect((await load(chosen)).preferences()).toEqual(chosen);
  });

  it("should save every choice, along with the others", async () => {
    const { preferences, setPreferences } = await load();

    setPreferences({ city: 1 });
    setPreferences({ theme: "light" });

    expect(preferences()).toEqual({ ...defaults, city: 1, theme: "light" });
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({ ...defaults, city: 1, theme: "light" });
  });

  it.each([
    "{",
    "null",
    "[]",
    { lang: "de", city: "1", alarm: "5", sunrise: "yes", theme: "blue" },
    { lang: 1, city: 1.5, alarm: 0.5, sunrise: 1, theme: null },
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

import { hasCity, preferences, setPreferences } from "../preferences";
import { CITIES, click, enter, FakeApi, find, mount, read, settle } from "../testing";
import { CityPicker } from "./city-picker";



describe("cityPicker", () => {
  let api: FakeApi;

  const locate = vi.fn<Geolocation["getCurrentPosition"]>();
  const dialog = () => find<HTMLDialogElement>("#city-dialog");
  const cities = () => read("#city-list li");
  const status = () => read(".near [role=status]")[0];

  // Answers the oldest request for the position of the visitor, undefined when they refuse.
  const answer = async (position?: { latitude: number; longitude: number }) => {
    const [success, fail] = locate.mock.calls.shift()!;

    if (position) {
      success({ coords: position } as GeolocationPosition);
    }
    else {
      fail?.({ code: 1 } as GeolocationPositionError);
    }

    await settle();
  };

  beforeEach(async () => {
    api = new FakeApi().install();
    locate.mockReset();
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition: locate } });
    await mount(() => <CityPicker name={CITIES[1].names} />);
  });

  it("should name the city, and only load the others once they are asked for", async () => {
    expect(read("h1")).toEqual(["Prayer times in Tangier"]);
    expect(dialog().open).toBe(false);
    expect(api.requests).toEqual([]);

    await click("#city-open");
    expect(dialog().open).toBe(true);
    expect(api.requests).toEqual(["timings/cities"]);
    expect(cities()).toEqual(["Casablanca", "Rabat", "Tangier", "مدينة"]);
    expect(read("[aria-current=true]")).toEqual(["Tangier"]);
  });

  it("should wait for the name of the city", async () => {
    const root = await mount(() => <CityPicker />);

    expect(read("h1", root)).toEqual(["Prayer times in …"]);
  });

  it("should tell that the cities are being loaded", async () => {
    const release = api.hold("timings/cities");

    await click("#city-open");
    expect(read(".dialog > .note")).toEqual(["…"]);
    expect(find<HTMLButtonElement>("#city-near").disabled).toBe(true);

    release();
    await settle();
    expect(read(".dialog > .note")).toEqual([]);
    expect(find<HTMLButtonElement>("#city-near").disabled).toBe(false);
  });

  it("should offer to try again when they could not be", async () => {
    const restore = api.refuse("timings/cities");

    await click("#city-open");
    expect(read(".dialog > .note")).toEqual([]);

    restore();
    await click(".failure button");
    expect(cities()).toHaveLength(4);
  });

  it("should change the city", async () => {
    expect(read("#locate")).toEqual([]);
    await click("#city-open");
    await click("#city-list li:nth-child(2) button");

    expect(preferences().city).toEqual(1);
    expect(dialog().open).toBe(false);
  });

  it("should search in any language, and pick the first one with the keyboard", async () => {
    await click("#city-open");
    await enter("#city-search", "CASA", "input");
    expect(cities()).toEqual(["Casablanca"]);

    await enter("#city-search", "الرباط", "input");
    expect(cities()).toEqual(["Rabat"]);

    const type = (key: string) => {
      const event = new KeyboardEvent("keydown", { key, cancelable: true, bubbles: true });

      find("#city-search").dispatchEvent(event);

      return event.defaultPrevented;
    };

    expect(type("a")).toBe(false);
    expect(preferences().city).toEqual(14);

    expect(type("Enter")).toBe(true);
    await settle();
    expect(preferences().city).toEqual(1);
    expect(dialog().open).toBe(false);
  });

  it("should tell that no city goes by a name", async () => {
    await click("#city-open");
    expect(read("#city-none")).toEqual([""]);

    await enter("#city-search", "Atlantis", "input");
    expect(cities()).toEqual([]);
    expect(read("#city-none")).toEqual(["No city goes by that name."]);

    find("#city-search").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await settle();
    expect(dialog().open).toBe(true);
  });

  it("should forget the search once it is opened again", async () => {
    await click("#city-open");
    await enter("#city-search", "Rabat", "input");
    await click(".dialog-head button");
    expect(dialog().open).toBe(false);

    await click("#city-open");
    expect(find<HTMLInputElement>("#city-search").value).toEqual("");
    expect(cities()).toHaveLength(4);
  });

  it("should close with a click next to it, not with one on it", async () => {
    await click("#city-open");
    await click(".dialog");
    expect(dialog().open).toBe(true);

    await click("#city-dialog");
    expect(dialog().open).toBe(false);
  });

  describe("the nearest city", () => {
    beforeEach(async () => {
      await click("#city-open");
      expect(status()).toEqual("Your position stays on this device.");
      await click("#city-near");
      expect(status()).toEqual("Finding your position…");
    });

    it("should be picked, without telling anyone where the visitor is", async () => {
      await answer({ latitude: 33.6, longitude: -7.6 });

      expect(preferences().city).toEqual(58);
      expect(dialog().open).toBe(false);
      expect(api.requests).toEqual(["timings/cities"]);
    });

    it("should tell that the visitor could not be located, until the cities are opened again", async () => {
      await answer();

      expect(status()).toEqual("Your position could not be found. Search for your city instead.");
      expect(dialog().open).toBe(true);

      await click(".dialog-head button");
      await click("#city-open");
      expect(status()).toEqual("Your position stays on this device.");
    });

    it("should ignore a position nobody waits for anymore", async () => {
      await click(".dialog-head button");
      await answer({ latitude: 33.6, longitude: -7.6 });
      expect(preferences().city).toEqual(14);

      // It may come once another one is waited for.
      await click("#city-open");
      await click("#city-near");
      await click(".dialog-head button");
      await click("#city-open");
      await click("#city-near");
      await answer({ latitude: 33.6, longitude: -7.6 });
      expect(preferences().city).toEqual(14);
      expect(status()).toEqual("Finding your position…");

      await click("#city-near");
      await answer();
      expect(status()).toEqual("Finding your position…");

      await answer({ latitude: 34, longitude: -6.8 });
      expect(preferences().city).toEqual(1);
    });
  });

  describe("the button next to the city", () => {
    const button = () => read("#locate");
    const status = () => read(".locate [role=status]");
    const casablanca = { latitude: 33.6, longitude: -7.6 };

    // The city was picked for the other tests.
    const forget = async () => {
      setPreferences({ city: undefined });
      await settle();
    };

    beforeEach(forget);

    it("should find the one of the visitors who did not pick any, once they tap it", async () => {
      expect(button()).toEqual(["Use my location"]);
      expect(find("#locate").title).toEqual("Your position stays on this device.");
      expect(status()).toEqual([""]);
      expect(locate).not.toHaveBeenCalled();
      expect(api.requests).toEqual([]);

      const focus = vi.spyOn(find("#city-open"), "focus");

      find("#locate").focus();
      await click("#locate");
      expect(status()).toEqual(["Finding your position…"]);

      // Some browsers would never answer without a limit.
      expect(locate).toHaveBeenCalledExactlyOnceWith(expect.any(Function), expect.any(Function), { maximumAge: 600_000, timeout: 15_000 });

      await answer(casablanca);
      expect(preferences().city).toEqual(58);
      expect(button()).toEqual([]);
      expect(document.activeElement).toBe(find("#city-open"));
      expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
      expect(api.requests).toEqual(["timings/cities"]);
    });

    it("should go away for good even when they are in the default city", async () => {
      await click("#locate");
      await answer({ latitude: 34, longitude: -6.8 });

      expect([preferences().city, hasCity()]).toEqual([1, true]);
      expect(button()).toEqual([]);
    });

    it("should leave the focus alone when it is not on the button", async () => {
      await click("#locate");
      await answer(casablanca);

      expect(document.activeElement).toBe(document.body);
    });

    it("should wait for the cities, which may come after the position", async () => {
      const release = api.hold("timings/cities");

      await click("#locate");
      await answer(casablanca);
      expect(status()).toEqual(["Finding your position…"]);
      expect(hasCity()).toBe(false);

      release();
      await settle();
      expect(preferences().city).toEqual(58);
    });

    it("should tell that the visitor could not be located, and let them try again", async () => {
      await click("#locate");
      await answer();
      expect(status()).toEqual(["Your position could not be found. Search for your city instead."]);
      expect(hasCity()).toBe(false);

      await click("#locate");
      expect(status()).toEqual(["Finding your position…"]);
      await answer(casablanca);
      expect(preferences().city).toEqual(58);
    });

    it("should tell so when the cities could not be loaded", async () => {
      api.refuse("timings/cities");
      await click("#locate");
      await answer(casablanca);

      expect(status()).toEqual(["Your position could not be found. Search for your city instead."]);
    });

    it("should not replace the city that was picked in the meantime", async () => {
      await click("#locate");
      await click("#city-open");
      await click("#city-list li:nth-child(3) button");
      expect(preferences().city).toEqual(14);
      expect(button()).toEqual([]);

      await answer(casablanca);
      expect(preferences().city).toEqual(14);
    });

    it("should not be there where browsers do not locate anyone", async () => {
      vi.stubGlobal("isSecureContext", false);

      const root = await mount(() => <CityPicker name={CITIES[0].names} />);

      expect(read("h1", root)).toEqual(["Prayer times in Rabat"]);
      expect(read("#locate", root)).toEqual([]);
    });
  });

  it("should tell so in a browser that cannot locate anyone", async () => {
    vi.stubGlobal("navigator", {});
    await click("#city-open");
    await click("#city-near");

    expect(status()).toEqual("Your position could not be found. Search for your city instead.");
  });

  it("should tell so when there is no city to be near to", async () => {
    api.on("timings/cities", () => []);
    await click("#city-open");
    await click("#city-near");
    await answer({ latitude: 33.6, longitude: -7.6 });

    expect(status()).toEqual("Your position could not be found. Search for your city instead.");
    expect(preferences().city).toEqual(14);
  });
});

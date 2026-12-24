import { setPreferences } from "../preferences";
import { browser, click, FakeApi, find, give, mount, read, settle } from "../testing";
import { Qibla } from "./qibla";



describe("qibla", () => {
  let api: FakeApi;

  beforeEach(async () => {
    api = new FakeApi().install();
    await mount(() => <Qibla />);
  });

  it("should tell the direction from the city, and point to it", async () => {
    expect(read("#qibla-text")).toEqual(["97.2° clockwise from the true north in Tangier, 4,684 km away from the Kaaba."]);
    expect(find("#needle").style.getPropertyValue("--direction")).toEqual("97.21deg");

    setPreferences({ city: 1 });
    await settle();
    expect(read("#qibla-text")[0]).toContain("in Rabat");
  });

  it("should tell when it is not known", async () => {
    setPreferences({ city: 9999 });
    await settle();

    expect(read("#qibla .failure")).toEqual(["The direction is not known for this city."]);
  });

  it("should not mind that the API did not tell which city it is", async () => {
    api.on("qibla", () => ({ city: null, coordinates: { latitude: 34, longitude: -6.8 }, direction: 90, distance: 4_800 }));
    setPreferences({ city: 1 });
    await settle();

    expect(read("#qibla-text")).toEqual(["90° clockwise from the true north in , 4,800 km away from the Kaaba."]);
  });

  it("should not offer the compass of a computer", () => {
    expect(document.querySelector("#compass-toggle")).toBeNull();
  });

  describe("with a compass", () => {
    const vibrate = vi.fn();

    beforeEach(async () => {
      vibrate.mockReset();
      browser.isTouch = true;
      vi.stubGlobal("DeviceOrientationEvent", class {});
      document.body.replaceChildren();
      await mount(() => <Qibla />);
    });

    afterEach(() => void vi.unstubAllGlobals());

    const face = async (webkitCompassHeading: number) => {
      await browser.hold({ webkitCompassHeading });

      return [...read(".guide .lead"), ...read(".guide [role=status]")];
    };

    it("should turn with the device, and tell which way the Qibla is", async () => {
      give(navigator, "vibrate", vibrate);
      expect(read("#compass-toggle")).toEqual(["Start the compass"]);
      expect(find("#compass").classList).not.toContain("live");

      await click("#compass-toggle");
      expect(read("#compass-toggle")).toEqual(["Start the compass"]);

      expect(await face(60)).toEqual(["37°", "Turn to the right"]);
      expect(find("#dial").style.getPropertyValue("--heading")).toEqual("-60deg");
      expect(find("#compass").classList).toContain("live");
      expect(read("#compass-toggle")).toEqual(["Stop the compass"]);

      expect(await face(120)).toEqual(["23°", "Turn to the left"]);
      expect(vibrate).not.toHaveBeenCalled();

      // Whoever faces it is not told otherwise at the slightest move.
      expect(await face(100)).toEqual(["3°", "You are facing the Qibla"]);
      expect(find("#compass").classList).toContain("facing");
      expect(await face(104)).toEqual(["7°", "You are facing the Qibla"]);
      expect(vibrate).toHaveBeenCalledTimes(1);
      expect(await face(106)).toEqual(["9°", "Turn to the left"]);
      expect(await face(104)).toEqual(["7°", "Turn to the left"]);

      await click("#compass-toggle");
      expect(find("#dial").style.getPropertyValue("--heading")).toEqual("0deg");
      expect(read(".guide [role=status]")).toEqual([""]);
      expect(find("#compass").classList).not.toContain("live");
    });

    it("should stop once there is nothing to point to", async () => {
      give(navigator, "vibrate", vibrate);
      await click("#compass-toggle");
      await face(60);

      setPreferences({ city: 9999 });
      await settle();
      await browser.hold({ webkitCompassHeading: 0 });
      expect(vibrate).not.toHaveBeenCalled();

      setPreferences({ city: 14 });
      await settle();
      expect(read("#compass-toggle")).toEqual(["Start the compass"]);
    });

    it("should do without the vibrations of the devices that have none", async () => {
      await click("#compass-toggle");
      expect(await face(97)).toEqual(["0°", "You are facing the Qibla"]);
    });

    it("should tell how to help an iPhone that does not know where the north is", async () => {
      await click("#compass-toggle");
      await browser.hold({ webkitCompassHeading: 0, webkitCompassAccuracy: -1 });

      expect(read(".guide .lead")).toEqual([]);
      expect(read(".guide [role=status]")).toEqual(["Looking for the north…"]);
      expect(read(".guide .note")).toEqual([expect.stringContaining("figure eight")]);
      expect(find("#compass").classList).not.toContain("live");

      expect(await face(60)).toEqual(["37°", "Turn to the right"]);
      await browser.hold({ webkitCompassHeading: 0, webkitCompassAccuracy: -1 });
      expect(read("#compass-toggle")).toEqual(["Stop the compass"]);

      await click("#compass-toggle");
      expect(read(".guide [role=status]")).toEqual([""]);
      expect(read(".guide .note")).toEqual([]);
    });

    it("should tell what is wrong with the compass", async () => {
      await click("#compass-toggle");
      await settle(3_000);
      expect(read(".guide [role=status]")).toEqual(["This device did not tell where it is heading."]);

      vi.stubGlobal("DeviceOrientationEvent", { requestPermission: async () => "denied" });
      await click("#compass-toggle");
      expect(read(".guide [role=status]")).toEqual(["Your browser was not allowed to read the compass."]);
    });
  });
});

import { createRoot } from "solid-js";
import { browser, own, settle } from "../testing";
import { createCompass, mayHaveCompass, toTurn } from "./compass";



describe("compass", () => {
  afterEach(() => vi.unstubAllGlobals());

  const start = async () => {
    const compass = own(createCompass);

    void compass.start();
    await settle();

    return compass;
  };

  it("should turn the short way", () => {
    expect([0, 10, 350, -350, 180, 181, 540, -90, 725].map(toTurn)).toEqual([0, 10, -10, 10, -180, -179, -180, -90, 5]);
  });

  it("should only be there on the devices that are held", () => {
    vi.stubGlobal("DeviceOrientationEvent", class {});
    expect(mayHaveCompass()).toBe(false);

    browser.isTouch = true;
    expect(mayHaveCompass()).toBe(true);

    // The pages that are not secure are not told about it.
    vi.unstubAllGlobals();

    const { DeviceOrientationEvent } = globalThis;

    Reflect.deleteProperty(globalThis, "DeviceOrientationEvent");
    expect(mayHaveCompass()).toBe(false);
    Object.assign(globalThis, { DeviceOrientationEvent });
  });

  it("should wait for the visitor to ask for it", async () => {
    vi.stubGlobal("DeviceOrientationEvent", class {});

    const { state, heading } = own(createCompass);

    await browser.hold({ absolute: true, alpha: 270 });
    expect([state(), heading()]).toEqual(["off", 0]);
  });

  it("should follow the devices that tell where the north is", async () => {
    vi.stubGlobal("DeviceOrientationEvent", class {});

    const { state, heading } = await start();

    expect(state()).toEqual("starting");

    // The angle goes the other way, and is only worth something once it is told from the north.
    await browser.hold({ alpha: 120 });
    await browser.hold({ absolute: true }, "deviceorientationabsolute");
    expect([state(), heading()]).toEqual(["starting", 0]);

    await browser.hold({ absolute: true, alpha: 270 }, "deviceorientationabsolute");
    expect([state(), heading()]).toEqual(["on", 90]);

    // It is not given up on once it told something.
    await settle(10_000);
    expect(state()).toEqual("on");
  });

  it("should go past the north without going all the way around", async () => {
    vi.stubGlobal("DeviceOrientationEvent", class {});

    const { heading, state, stop } = await start();
    const headings: number[] = [];

    for (const webkitCompassHeading of [350, 10, 180, 300, 20, 340]) {
      await browser.hold({ webkitCompassHeading });
      headings.push(heading());
    }

    expect(headings).toEqual([-10, 10, 180, 300, 380, 340]);

    for (const webkitCompassHeading of [90, 200, 310, 30]) {
      await browser.hold({ webkitCompassHeading });
    }

    expect(heading()).toEqual(750);

    // The north is back at the top, from where it already is.
    stop();
    await settle();
    expect([state(), heading()]).toEqual(["off", 720]);

    await browser.hold({ webkitCompassHeading: 90 });
    expect([state(), heading()]).toEqual(["off", 720]);
  });

  it("should go by the top of the screen, whichever way it is held", async () => {
    vi.stubGlobal("DeviceOrientationEvent", class {});
    vi.stubGlobal("screen", { orientation: { angle: 90 } });

    const { heading } = await start();

    await browser.hold({ webkitCompassHeading: 20 });
    expect(heading()).toEqual(110);
  });

  it("should ask the browsers that want it for it first", async () => {
    const requestPermission = vi.fn(async () => "granted");

    vi.stubGlobal("DeviceOrientationEvent", { requestPermission });

    const { heading, state } = await start();

    expect(requestPermission).toHaveBeenCalledExactlyOnceWith(true);

    await browser.hold({ webkitCompassHeading: 45 });
    expect([state(), heading()]).toEqual(["on", 45]);
  });

  it("should tell when it is refused", async () => {
    vi.stubGlobal("DeviceOrientationEvent", { requestPermission: async () => "denied" });

    const refused = await start();

    await browser.hold({ webkitCompassHeading: 45 });
    expect(refused.state()).toEqual("denied");

    vi.stubGlobal("DeviceOrientationEvent", { requestPermission: async () => Promise.reject(new Error("Not from a tap")) });
    expect((await start()).state()).toEqual("denied");
  });

  it("should tell when the device has none", async () => {
    vi.stubGlobal("DeviceOrientationEvent", class {});

    const { state } = await start();

    await settle(2_900);
    expect(state()).toEqual("starting");
    await settle(200);
    expect(state()).toEqual("missing");
  });

  it("should wait for the iPhones that do not know where the north is yet", async () => {
    vi.stubGlobal("DeviceOrientationEvent", class {});

    const { state, heading } = await start();

    await browser.hold({ webkitCompassHeading: 0, webkitCompassAccuracy: -1 });
    await settle(10_000);
    expect([state(), heading()]).toEqual(["lost", 0]);

    await browser.hold({ webkitCompassHeading: 60, webkitCompassAccuracy: 0 });
    expect([state(), heading()]).toEqual(["on", 60]);

    // It may lose it again, which is no time to go by where it last was.
    await browser.hold({ webkitCompassHeading: 0, webkitCompassAccuracy: -1 });
    expect([state(), heading()]).toEqual(["lost", 0]);

    await browser.hold({ webkitCompassHeading: 30, webkitCompassAccuracy: 25 });
    await browser.hold({ webkitCompassHeading: null, webkitCompassAccuracy: null });
    expect(state()).toEqual("lost");
  });

  it("should keep on working when it was started twice", async () => {
    vi.stubGlobal("DeviceOrientationEvent", class {});

    const compass = await start();

    await settle(1_000);
    void compass.start();
    await settle(2_500);
    expect(compass.state()).toEqual("starting");

    await browser.hold({ webkitCompassHeading: 45 });
    await settle(10_000);
    expect(compass.state()).toEqual("on");
  });

  it("should not go on once it was stopped, nor once the page is gone", async () => {
    vi.stubGlobal("DeviceOrientationEvent", class {});

    const { state, stop } = await start();

    stop();
    await settle(10_000);
    expect(state()).toEqual("off");

    const [compass, dispose] = createRoot(dispose => [createCompass(), dispose] as const);

    void compass.start();
    await settle();
    dispose();
    await browser.hold({ webkitCompassHeading: 45 });
    await settle(10_000);
    expect([compass.state(), compass.heading()]).toEqual(["starting", 0]);
  });

  it("should not start once it was stopped", async () => {
    let answer!: (permission: string) => void;

    vi.stubGlobal("DeviceOrientationEvent", { requestPermission: async () => new Promise(resolve => answer = resolve) });

    const { state, stop } = await start();

    stop();
    answer("granted");
    await settle();
    await browser.hold({ webkitCompassHeading: 45 });
    expect(state()).toEqual("off");
  });
});

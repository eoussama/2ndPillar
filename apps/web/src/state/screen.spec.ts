import { createRoot } from "solid-js";
import { onTestFinished } from "vitest";
import { own, settle } from "../testing";
import { createFullScreen, createPresence, keepAwake } from "./screen";



/**
 * @description
 * Gives something that jsdom does not have to an object, until the test is over.
 *
 * @param target The object.
 * @param name The name of the property.
 * @param value What it is worth.
 */
function give(target: object, name: string, value: unknown): void {
  Object.defineProperty(target, name, { value, configurable: true, writable: true });
  onTestFinished(() => void Reflect.deleteProperty(target, name));
}

describe("screen", () => {
  describe("presence", () => {
    it("should end a few seconds after the last sign", async () => {
      const isThere = own(createPresence);

      await settle(3_900);
      expect(isThere()).toBe(true);

      document.dispatchEvent(new Event("pointermove"));
      await settle(3_900);
      expect(isThere()).toBe(true);

      await settle(200);
      expect(isThere()).toBe(false);

      for (const sign of ["keydown", "pointerdown", "focusin"]) {
        document.dispatchEvent(new Event(sign));
        await settle();
        expect(isThere()).toBe(true);

        await settle(4_000);
        expect(isThere()).toBe(false);
      }
    });

    it("should not be waited for once the page is gone", async () => {
      const dispose = createRoot((dispose) => {
        createPresence();

        return dispose;
      });

      await settle();
      expect(vi.getTimerCount()).toEqual(1);

      dispose();
      document.dispatchEvent(new Event("keydown"));
      expect(vi.getTimerCount()).toEqual(0);
    });
  });

  describe("light", () => {
    const release = vi.fn(async () => {});
    const request = vi.fn(async () => ({ release }));

    const show = async (visibilityState: string) => {
      give(document, "visibilityState", visibilityState);
      document.dispatchEvent(new Event("visibilitychange"));
      await settle();
    };

    beforeEach(() => {
      release.mockClear();
      request.mockReset().mockImplementation(async () => ({ release }));
    });

    it("should stay on, again each time the page is back", async () => {
      give(navigator, "wakeLock", { request });
      own(keepAwake);
      await settle();
      expect(request).toHaveBeenCalledExactlyOnceWith("screen");

      await show("hidden");
      expect(request).toHaveBeenCalledTimes(1);
      await show("visible");
      expect(request).toHaveBeenCalledTimes(2);
    });

    it("should not be asked for by the browsers that cannot do it", async () => {
      own(keepAwake);
      await settle();
      expect(request).not.toHaveBeenCalled();
    });

    it("should do without it when it is refused", async () => {
      request.mockRejectedValue(new DOMException("Low battery", "NotAllowedError"));
      give(navigator, "wakeLock", { request });
      own(keepAwake);
      await settle();
      await show("visible");
      expect(request).toHaveBeenCalledTimes(2);
    });

    it("should be left to the device once the page is gone, even while it is asked for", async () => {
      give(navigator, "wakeLock", { request });

      const [first, second] = [0, 1].map(() => createRoot((dispose) => {
        keepAwake();

        return dispose;
      }));

      await settle();
      first();
      expect(release).toHaveBeenCalledTimes(1);

      let answer!: (lock: { release: typeof release }) => void;

      request.mockImplementation(async () => new Promise(resolve => answer = resolve));
      await show("visible");
      second();
      expect(release).toHaveBeenCalledTimes(2);

      answer({ release });
      await settle();
      expect(release).toHaveBeenCalledTimes(3);
    });

    it("should not have anything to give back when it was refused while the page was leaving", async () => {
      let refuse!: (error: Error) => void;

      give(navigator, "wakeLock", { request });
      request.mockImplementation(async () => new Promise((_, reject) => refuse = reject));

      const dispose = createRoot((dispose) => {
        keepAwake();

        return dispose;
      });

      await settle();
      dispose();
      refuse(new Error("Refused"));
      await settle();
      expect(release).not.toHaveBeenCalled();
    });
  });

  describe("full screen", () => {
    it("should not be offered by the browsers that have none", () => {
      expect(own(createFullScreen).toggle).toBeUndefined();
    });

    it("should be taken, then given back", async () => {
      const follow = async (element: Element | null) => {
        give(document, "fullscreenElement", element);
        document.dispatchEvent(new Event("fullscreenchange"));
        await settle();
      };

      const enter = vi.fn(async () => {});
      const exit = vi.fn(async () => {});

      give(document, "fullscreenEnabled", true);
      give(document, "exitFullscreen", exit);
      give(document.documentElement, "requestFullscreen", enter);

      const { isFull, toggle } = own(createFullScreen);

      await settle();
      toggle?.();
      expect(enter).toHaveBeenCalledTimes(1);
      await follow(document.documentElement);
      expect(isFull()).toBe(true);

      toggle?.();
      expect(exit).toHaveBeenCalledTimes(1);
      await follow(null);
      expect(isFull()).toBe(false);

      // Nobody is there to follow it anymore.
      const [gone, dispose] = createRoot(dispose => [createFullScreen(), dispose] as const);

      await settle();
      dispose();
      await follow(document.documentElement);
      expect([isFull(), gone.isFull()]).toEqual([true, false]);
      await follow(null);

      // It is up to the browser.
      enter.mockRejectedValue(new TypeError("Not from a tap"));
      toggle?.();
      await settle();
      expect(isFull()).toBe(false);
    });
  });
});

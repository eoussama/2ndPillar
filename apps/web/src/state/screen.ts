import type { Accessor } from "solid-js";
import { tryCatch } from "@eoussama/core";
import { createSignal, onSettled } from "solid-js";



/**
 * @description
 * How long after someone was last there, in milliseconds.
 */
const PATIENCE = 4_000;

/**
 * @description
 * What tells that someone is there.
 */
const SIGNS = ["pointermove", "pointerdown", "keydown", "focusin"];

/**
 * @description
 * Tells whether someone is in front of the page, using it.
 *
 * @returns Whether there is, which starts being so.
 */
export function createPresence(): Accessor<boolean> {
  const [isThere, setThere] = createSignal(true);

  onSettled(() => {
    let timer: ReturnType<typeof setTimeout>;

    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(setThere, PATIENCE, false);
    };

    const notice = () => {
      setThere(true);
      wait();
    };

    wait();
    SIGNS.forEach(name => document.addEventListener(name, notice));

    return () => {
      clearTimeout(timer);
      SIGNS.forEach(name => document.removeEventListener(name, notice));
    };
  });

  return isThere;
}

/**
 * @description
 * Keeps the screen of the device on for as long as the page is there, in the browsers that can.
 */
export function keepAwake(): void {
  onSettled(() => {
    let isOver = false;
    let lock: WakeLockSentinel | null = null;

    // It is lost each time the page is hidden, and refused to the devices that run out of battery.
    const ask = async () => {
      if (!("wakeLock" in navigator) || document.visibilityState !== "visible") {
        return;
      }

      [, lock] = await tryCatch(async () => navigator.wakeLock.request("screen"));

      if (isOver) {
        await lock?.release();
      }
    };

    void ask();
    document.addEventListener("visibilitychange", ask);

    return () => {
      isOver = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release();
    };
  });
}

/**
 * @description
 * What takes the whole screen.
 */
export type TFullScreen = {

  /**
   * @description
   * Whether it does.
   */
  isFull: Accessor<boolean>;

  /**
   * @description
   * Takes it, or gives it back. Undefined in the browsers that have no such thing.
   */
  toggle: (() => void) | undefined;
};

/**
 * @description
 * Lets the page take the whole screen.
 *
 * @returns What does.
 */
export function createFullScreen(): TFullScreen {
  const [isFull, setFull] = createSignal(false);

  onSettled(() => {
    const follow = () => setFull(document.fullscreenElement !== null);

    document.addEventListener("fullscreenchange", follow);

    return () => document.removeEventListener("fullscreenchange", follow);
  });

  // The browser may refuse, which leaves the page as it is.
  const toggle = () => {
    void tryCatch(async () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
  };

  return { isFull, toggle: document.fullscreenEnabled ? toggle : undefined };
}

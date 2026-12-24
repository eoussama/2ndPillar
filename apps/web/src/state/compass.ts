import type { TNullable } from "@eoussama/core";
import type { Accessor } from "solid-js";
import { isDefined, tryCatch } from "@eoussama/core";
import { createSignal, onCleanup } from "solid-js";



/**
 * @description
 * What the compass of the device is up to: `denied` when the visitor or the browser refused, and
 * `missing` when the device never told where it is heading.
 */
export type TCompassState = "denied" | "missing" | "off" | "on" | "starting";

/**
 * @description
 * The compass of the device.
 */
export type TCompass = {

  /**
   * @description
   * What it is up to.
   */
  state: Accessor<TCompassState>;

  /**
   * @description
   * Where the top of the screen is heading, in degrees clockwise from the north. It goes past 360
   * and below 0 rather than jumping from one to the other, for what follows it to turn the short way.
   */
  heading: Accessor<number>;

  /**
   * @description
   * Starts it, once the visitor asked for it: browsers refuse otherwise.
   */
  start: () => Promise<void>;

  /**
   * @description
   * Stops it, the north being at the top again.
   */
  stop: () => void;
};

/**
 * @description
 * What a device tells of the way it is held, the last two being the ones of iPhones.
 */
type TReading = Pick<DeviceOrientationEvent, "absolute" | "alpha"> & { webkitCompassHeading?: TNullable<number>; webkitCompassAccuracy?: TNullable<number> };

/**
 * @description
 * Chrome only tells where the north is through an event of its own.
 */
const EVENTS = ["deviceorientationabsolute", "deviceorientation"];

/**
 * @description
 * How long a device is given to tell where it is heading, in milliseconds.
 */
const PATIENCE = 3_000;

/**
 * @description
 * Tells how to turn by an angle the short way.
 *
 * @param degrees The angle, in degrees.
 * @returns The same one between -180 and 180, clockwise when it is positive.
 */
export function toTurn(degrees: number): number {
  return ((degrees % 360) + 540) % 360 - 180;
}

/**
 * @description
 * Whether the device may have a compass: computers don't, and browsers hide it from the pages that
 * are not secure.
 *
 * @returns Whether it may.
 */
export function mayHaveCompass(): boolean {
  return "DeviceOrientationEvent" in globalThis && matchMedia("(pointer: coarse)").matches;
}

/**
 * @description
 * Tells where the top of the device is heading.
 *
 * @param reading What it tells of the way it is held.
 * @returns The heading in degrees clockwise from the north, undefined when it doesn't know where the north is.
 */
function getHeading(reading: TReading): number | undefined {
  const { absolute, alpha, webkitCompassHeading: heading, webkitCompassAccuracy: accuracy } = reading;

  // An iPhone that doesn't know either says that it is the north, with an accuracy below 0.
  if (isDefined(heading)) {
    return (accuracy ?? 0) < 0 ? undefined : heading;
  }

  return absolute && alpha !== null ? 360 - alpha : undefined;
}

/**
 * @description
 * Asks for the right to read the compass, in the browsers that want it to be asked for: the ones of
 * iPhones, and lately Chrome, which tells apart who also wants to know where the north is.
 *
 * @returns Whether it can be read.
 */
async function isAllowed(): Promise<boolean> {
  const { requestPermission } = DeviceOrientationEvent as unknown as { requestPermission?: (absolute: boolean) => Promise<PermissionState> };

  if (!requestPermission) {
    return true;
  }

  const [, answer] = await tryCatch(async () => requestPermission.call(DeviceOrientationEvent, true));

  return answer === "granted";
}

/**
 * @description
 * Follows the compass of the device, from when it is asked to.
 *
 * @returns The compass.
 */
export function createCompass(): TCompass {
  const [state, setState] = createSignal<TCompassState>("off");
  const [heading, setHeading] = createSignal(0);

  let attempt = 0;
  let timer: ReturnType<typeof setTimeout>;

  const read = (event: Event) => {
    const reading = getHeading(event as unknown as TReading);

    if (reading === undefined) {
      return;
    }

    // The top of the screen is not the one of the device once it is held sideways.
    const { angle } = "orientation" in screen ? screen.orientation : { angle: 0 };

    clearTimeout(timer);
    setHeading(last => last + toTurn(reading + angle - last));
    setState("on");
  };

  const release = () => {
    attempt++;
    clearTimeout(timer);
    EVENTS.forEach(name => removeEventListener(name, read));
  };

  const end = (why: TCompassState) => {
    release();
    setHeading(last => Math.round(last / 360) * 360);
    setState(why);
  };

  const start = async () => {
    // Whoever is in a hurry may ask for it more than once.
    release();

    const current = attempt;

    setState("starting");

    const allowed = await isAllowed();

    if (current !== attempt) {
      return;
    }

    if (!allowed) {
      end("denied");

      return;
    }

    EVENTS.forEach(name => addEventListener(name, read));
    timer = setTimeout(end, PATIENCE, "missing");
  };

  onCleanup(release);

  return { state, heading, start, stop: () => end("off") };
}

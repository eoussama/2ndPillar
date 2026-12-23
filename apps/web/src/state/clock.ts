import { createSignal } from "solid-js";



const [now, setNow] = createSignal(Date.now());

/**
 * @description
 * Gets the time of the device, in milliseconds. Whatever reads it follows it every second.
 */
export { now };

/**
 * @description
 * Keeps the time going.
 *
 * @returns What stops it.
 */
export function startClock(): () => void {
  let timer: ReturnType<typeof setTimeout>;

  // At the beginning of each second, for none of them to be skipped.
  const tick = () => {
    clearTimeout(timer);
    setNow(Date.now());
    timer = setTimeout(tick, 1_000 - Date.now() % 1_000);
  };

  tick();

  // Timers are paused along with the page.
  document.addEventListener("visibilitychange", tick);

  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", tick);
  };
}

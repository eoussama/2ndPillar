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
  const tick = () => void setNow(Date.now());
  const timer = setInterval(tick, 1_000);

  // Timers are paused along with the page.
  document.addEventListener("visibilitychange", tick);

  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", tick);
  };
}

import { createSignal } from "solid-js";
import { ROOT_URL } from "./config";



/**
 * @description
 * What browsers based on Chromium tell when the website can be installed.
 */
type TInstallEvent = Event & { prompt: () => Promise<unknown> };

const [offer, setOffer] = createSignal<TInstallEvent>();

// Only told once, maybe before anything is on the page.
addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  setOffer(event as TInstallEvent);
});

addEventListener("appinstalled", () => setOffer(undefined));

/**
 * @description
 * Tells how the website can be installed on the device.
 *
 * @returns `button` when the browser can be asked to, `menu` when it is up to the visitor on an
 * iPhone or an iPad, and undefined when it cannot be, or already is.
 */
export function getInstall(): "button" | "menu" | undefined {
  if (offer()) {
    return "button";
  }

  return "standalone" in navigator && !navigator.standalone ? "menu" : undefined;
}

/**
 * @description
 * Asks the browser to install the website, which it only accepts once.
 */
export function install(): void {
  void offer()?.prompt();
  setOffer(undefined);
}

/**
 * @description
 * Lets the website open without a connection, in the browsers that allow it.
 */
export function startWorker(): void {
  if ("serviceWorker" in navigator) {
    // The page works without it, as long as there is a connection.
    navigator.serviceWorker.register(new URL("worker.js", ROOT_URL)).catch(() => {});
  }
}

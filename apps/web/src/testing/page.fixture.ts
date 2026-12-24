import type { JSX } from "@solidjs/web";
import type { TTodayQuery } from "../state/today";
import { render } from "@solidjs/web";
import { createRoot, flush } from "solid-js";
import { onTestFinished, vi } from "vitest";
import { preferences } from "../preferences";
import { startClock } from "../state/clock";
import { createToday } from "../state/today";



/**
 * @description
 * Lets what is waiting happen: requests, then what they change on the page.
 *
 * @param milliseconds How much time goes by.
 * @returns A promise that resolves once nothing is left to do.
 */
export async function settle(milliseconds = 0): Promise<void> {
  flush();
  await vi.advanceTimersByTimeAsync(milliseconds);
  flush();
  await vi.advanceTimersByTimeAsync(0);
  flush();
}

/**
 * @description
 * Puts something on the page until the test is over.
 *
 * @param component What to put on it.
 * @returns What it was put in.
 */
export async function mount(component: () => JSX.Element): Promise<HTMLElement> {
  const root = document.createElement("div");

  document.body.append(root);

  const dispose = render(component, root);

  onTestFinished(() => {
    dispose();
    root.remove();
  });

  await settle();

  return root;
}

/**
 * @description
 * Puts what needs the prayer times of the day on the page, at a time.
 *
 * @param time The time of the device, in milliseconds.
 * @param component What to put on it.
 * @returns What it was put in.
 */
export async function mountAt(time: number, component: (today: TTodayQuery) => JSX.Element): Promise<HTMLElement> {
  vi.setSystemTime(time);
  onTestFinished(startClock());
  flush();

  return mount(() => {
    const today = createToday(() => preferences().city);

    return component(today);
  });
}

/**
 * @description
 * Goes to an address until the test is over, before what reads it is loaded.
 *
 * @param address The address.
 * @param page What the build writes in the page of a city.
 * @param page.city The identifier of the city.
 * @param page.lang The language of the page.
 */
export function visit(address: string, page: { city?: string; lang?: string } = {}): void {
  const root = document.documentElement;

  const put = (address: string, { city, lang }: typeof page) => {
    history.replaceState(null, "", address);
    root.lang = lang ?? "en";

    for (const [name, value] of Object.entries({ city, root: city && "../../" })) {
      if (value === undefined) {
        delete root.dataset[name];
      }
      else {
        root.dataset[name] = value;
      }
    }
  };

  put(address, page);
  onTestFinished(() => put("/", {}));
}

/**
 * @description
 * Goes to a time, as if the device had been asleep until then.
 *
 * @param time The time.
 * @returns A promise that resolves once nothing is left to do.
 */
export async function goTo(time: number): Promise<void> {
  vi.setSystemTime(time);
  document.dispatchEvent(new Event("visibilitychange"));
  await settle();
}

/**
 * @description
 * Runs something that needs an owner, until the test is over.
 *
 * @param run What to run.
 * @returns What it returns.
 */
export function own<T>(run: () => T): T {
  return createRoot((dispose) => {
    onTestFinished(() => dispose());

    return run();
  });
}

/**
 * @description
 * Finds an element, and fails when it is not there.
 *
 * @param selector What to look for.
 * @returns The element.
 */
export function find<T extends Element = HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);

  if (!element) {
    throw new Error(`Nothing matches ${selector}`);
  }

  return element;
}

/**
 * @description
 * Gets the text of an element the way it is read, or of all of them.
 *
 * @param selector What to look for.
 * @param root Where to look for it.
 * @returns The texts.
 */
export function read(selector: string, root: ParentNode = document): string[] {
  return [...root.querySelectorAll(selector)].map(element => (element.textContent ?? "").replace(/\s+/g, " ").trim());
}

/**
 * @description
 * Clicks on an element.
 *
 * @param selector What to look for.
 * @returns A promise that resolves once nothing is left to do.
 */
export async function click(selector: string): Promise<void> {
  find(selector).click();
  await settle();
}

/**
 * @description
 * Enters something into a field, or picks it from a list.
 *
 * @param selector What to look for.
 * @param value What to enter.
 * @param event What the field tells about it.
 * @returns A promise that resolves once nothing is left to do.
 */
export async function enter(selector: string, value: string, event: "change" | "input" = "change"): Promise<void> {
  const field = find<HTMLInputElement>(selector);

  field.value = value;
  field.dispatchEvent(new Event(event, { bubbles: true }));
  await settle();
}

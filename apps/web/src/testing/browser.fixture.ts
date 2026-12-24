import { onTestFinished, vi } from "vitest";
import { settle } from "./page.fixture";



/**
 * @description
 * Stands for the observers of the browser, which jsdom has none of: nothing is ever laid out.
 */
class FakeObserver {
  // #region Properties

  /**
   * @description
   * The ones that are watching something, whatever they watch for.
   */
  static readonly active = new Set<FakeObserver>();

  /**
   * @description
   * What it watches.
   */
  readonly targets = new Set<Element>();

  // #endregion

  // #region Constructor

  constructor(readonly callback: (entries: Array<{ target: Element; isIntersecting: boolean }>) => void) { }

  // #endregion

  // #region Methods

  /**
   * @description
   * Watches an element.
   *
   * @param target The element.
   */
  observe(target: Element): void {
    this.targets.add(target);
    FakeObserver.active.add(this);
  }

  /**
   * @description
   * Stops watching an element.
   *
   * @param target The element.
   */
  unobserve(target: Element): void {
    this.targets.delete(target);
  }

  /**
   * @description
   * Stops watching everything.
   */
  disconnect(): void {
    this.targets.clear();
    FakeObserver.active.delete(this);
  }

  // #endregion
}

class FakeIntersectionObserver extends FakeObserver { }

class FakeResizeObserver extends FakeObserver { }

/**
 * @description
 * Lists the observers of a kind that are watching something.
 *
 * @param type The kind.
 * @returns The observers.
 */
function getActive(type: typeof FakeObserver): FakeObserver[] {
  return [...FakeObserver.active].filter(observer => observer instanceof type);
}

/**
 * @description
 * What the browser of the visitor is like, for the tests to change it.
 */
export const browser = {

  /**
   * @description
   * Whether the visitor asked for less motion.
   */
  isStill: true,

  /**
   * @description
   * Whether the screen is a touch one, such as the one of a phone.
   */
  isTouch: false,

  /**
   * @description
   * Opens the printing window.
   */
  print: vi.fn(),

  /**
   * @description
   * Holds the device another way.
   *
   * @param reading What it tells of it.
   * @param reading.absolute Whether it knows where the north is.
   * @param reading.alpha How far it is turned counterclockwise.
   * @param reading.webkitCompassHeading Where its top is heading, on iPhones.
   * @param reading.webkitCompassAccuracy How far off that may be, below 0 when it is not known.
   * @param type The event it does so with.
   * @returns A promise that resolves once nothing is left to do.
   */
  async hold(reading: { absolute?: boolean; alpha?: number | null; webkitCompassHeading?: number | null; webkitCompassAccuracy?: number | null }, type = "deviceorientation"): Promise<void> {
    dispatchEvent(Object.assign(new Event(type), { absolute: false, alpha: null }, reading));
    await settle();
  },

  /**
   * @description
   * Tells whether an element is on the screen.
   *
   * @param target The element.
   * @param isIntersecting Whether it is.
   */
  scrollTo(target: Element, isIntersecting = true): void {
    for (const observer of getActive(FakeIntersectionObserver)) {
      if (observer.targets.has(target)) {
        observer.callback([{ target, isIntersecting }]);
      }
    }
  },

  /**
   * @description
   * Tells that something has another size.
   */
  resize(): void {
    for (const observer of getActive(FakeResizeObserver)) {
      observer.callback([]);
    }
  },

  /**
   * @description
   * Whether the size of an element is watched.
   *
   * @param target The element.
   * @returns Whether it is.
   */
  isMeasured: (target: Element) => getActive(FakeResizeObserver).some(observer => observer.targets.has(target)),
};

/**
 * @description
 * Gives something that jsdom does not have to an object, until the test is over.
 *
 * @param target The object.
 * @param name The name of the property.
 * @param value What it is worth.
 */
export function give(target: object, name: string, value: unknown): void {
  Object.defineProperty(target, name, { value, configurable: true, writable: true });
  onTestFinished(() => void Reflect.deleteProperty(target, name));
}

/**
 * @description
 * Adds what jsdom does not have.
 */
export function installBrowser(): void {
  Object.assign(globalThis, {
    isSecureContext: true,
    IntersectionObserver: FakeIntersectionObserver,
    ResizeObserver: FakeResizeObserver,
    matchMedia: (query: string) => ({
      get matches() {
        return query === "(pointer: coarse)" ? browser.isTouch : query === "(prefers-reduced-motion: reduce)" && browser.isStill;
      },
    }),
    print: browser.print,
  });

  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      this.open = true;
    },
    close(this: HTMLDialogElement) {
      this.open = false;
      this.dispatchEvent(new Event("close"));
    },
  });
}

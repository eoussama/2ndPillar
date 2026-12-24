import { vi } from "vitest";



/**
 * @description
 * Stands for the observers of the browser, which jsdom has none of: nothing is ever laid out.
 */
class FakeObserver {
  // #region Properties

  /**
   * @description
   * The ones that are watching something.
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
    (this.constructor as typeof FakeObserver).active.add(this);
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
    (this.constructor as typeof FakeObserver).active.delete(this);
  }

  // #endregion
}

class FakeIntersectionObserver extends FakeObserver {
  static override readonly active = new Set<FakeObserver>();
}

class FakeResizeObserver extends FakeObserver {
  static override readonly active = new Set<FakeObserver>();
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
   * Opens the printing window.
   */
  print: vi.fn(),

  /**
   * @description
   * Tells whether an element is on the screen.
   *
   * @param target The element.
   * @param isIntersecting Whether it is.
   */
  scrollTo(target: Element, isIntersecting = true): void {
    for (const observer of FakeIntersectionObserver.active) {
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
    for (const observer of FakeResizeObserver.active) {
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
  isMeasured: (target: Element) => [...FakeResizeObserver.active].some(observer => observer.targets.has(target)),
};

/**
 * @description
 * Adds what jsdom does not have.
 */
export function installBrowser(): void {
  Object.assign(globalThis, {
    IntersectionObserver: FakeIntersectionObserver,
    ResizeObserver: FakeResizeObserver,
    matchMedia: (query: string) => ({ get matches() { return query === "(prefers-reduced-motion: reduce)" && browser.isStill; } }),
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

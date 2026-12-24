import { change, isStill, reveal } from "./motion";
import { browser } from "./testing";



describe("motion", () => {
  const root = document.documentElement;

  it("should reveal an element the first time it is scrolled to", () => {
    const element = document.createElement("div");

    reveal(element);
    browser.scrollTo(element, false);
    expect(element.dataset.seen).toBeUndefined();

    browser.scrollTo(element);
    expect(element.dataset.seen).toEqual("");

    delete element.dataset.seen;
    browser.scrollTo(element);
    expect(element.dataset.seen).toBeUndefined();
  });

  it("should not wait for what left the page", () => {
    const element = document.createElement("div");

    reveal(element)();
    browser.scrollTo(element);

    expect(element.dataset.seen).toBeUndefined();
  });

  describe("change", () => {
    const transitions: Array<{ update: () => void; ready: PromiseWithResolvers<void>; finished: PromiseWithResolvers<void> }> = [];
    const animate = vi.fn();
    const flush = async () => vi.advanceTimersByTimeAsync(0);

    beforeEach(() => {
      browser.isStill = false;
      transitions.length = 0;
      animate.mockReset();
      root.animate = animate;

      document.startViewTransition = ((update: () => void) => {
        const [ready, finished] = [Promise.withResolvers<void>(), Promise.withResolvers<void>()];

        transitions.push({ update, ready, finished });
        update();

        return { ready: ready.promise, finished: finished.promise };
      }) as unknown as typeof document.startViewTransition;
    });

    afterEach(() => {
      delete (document as Partial<Document>).startViewTransition;
      delete (root as Partial<HTMLElement>).animate;
      delete root.dataset.growing;
    });

    const place = (left: number, top: number) => {
      const element = document.createElement("select");

      element.getBoundingClientRect = () => ({ left, top, width: 40, height: 20 }) as DOMRect;

      return element;
    };

    it("should only make the change for the visitors who asked for less motion", () => {
      const update = vi.fn();

      browser.isStill = true;
      expect(isStill()).toBe(true);
      change(update);

      expect(update).toHaveBeenCalledTimes(1);
      expect(transitions).toEqual([]);
    });

    it("should only make the change in the browsers that know no better", () => {
      const update = vi.fn();

      delete (document as Partial<Document>).startViewTransition;
      change(update);

      expect(update).toHaveBeenCalledTimes(1);
    });

    it("should fade", async () => {
      const update = vi.fn();

      change(update);
      transitions[0].ready.resolve();
      transitions[0].finished.resolve();
      await flush();

      expect(update).toHaveBeenCalledTimes(1);
      expect(root.dataset.growing).toBeUndefined();
      expect(animate).not.toHaveBeenCalled();
    });

    it("should grow out of what it was changed from, all the way to the farthest corner", async () => {
      vi.stubGlobal("innerWidth", 1_000);
      vi.stubGlobal("innerHeight", 800);

      // The middle of it is at 100 × 200, then at 900 × 700.
      change(() => {}, place(80, 190));
      expect(root.dataset.growing).toEqual("");
      transitions[0].ready.resolve();
      await flush();

      change(() => {}, place(880, 690));
      transitions[1].ready.resolve();
      await flush();

      expect(animate.mock.calls.map(([{ clipPath }]) => clipPath)).toEqual([
        ["circle(0 at 100px 200px)", `circle(${Math.hypot(900, 600)}px at 100px 200px)`],
        ["circle(0 at 900px 700px)", `circle(${Math.hypot(900, 700)}px at 900px 700px)`],
      ]);
      expect(animate).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ duration: 700, pseudoElement: "::view-transition-new(root)" }));
    });

    it("should stop growing with the last change only", async () => {
      change(() => {}, place(0, 0));
      change(() => {}, place(0, 0));

      transitions[0].ready.reject(new DOMException("Skipped", "AbortError"));
      transitions[0].finished.resolve();
      await flush();
      expect(root.dataset.growing).toEqual("");
      expect(animate).not.toHaveBeenCalled();

      transitions[1].finished.resolve();
      await flush();
      expect(root.dataset.growing).toBeUndefined();
    });

    it("should fade when the previous change was still growing", () => {
      change(() => {}, place(0, 0));
      change(() => {});

      expect(root.dataset.growing).toBeUndefined();
    });
  });
});

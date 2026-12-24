const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// Not a share of the window: the end of the page would never get that far up a tall one.
const observer = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (isIntersecting) {
      (target as HTMLElement).dataset.seen = "";
      observer.unobserve(target);
    }
  }
}, { rootMargin: "0px 0px -64px 0px" });

let latest = 0;

/**
 * @description
 * Whether the visitor asked their device for less motion.
 *
 * @returns Whether they did.
 */
export const isStill = () => reduced.matches;

/**
 * @description
 * Marks an element the first time it is scrolled to, which the styles reveal it from.
 *
 * @param element The element.
 * @returns What stops waiting for it.
 */
export function reveal(element: HTMLElement): () => void {
  observer.observe(element);

  return () => observer.unobserve(element);
}

/**
 * @description
 * Changes the whole page smoothly: the new one fades in, or grows out of what it was changed from.
 *
 * @param update Changes the page, right away.
 * @param from What the new page grows out of.
 */
export function change(update: () => void, from?: Element): void {
  if (isStill() || !("startViewTransition" in document)) {
    update();

    return;
  }

  const root = document.documentElement;
  const current = ++latest;

  if (from) {
    root.dataset.growing = "";
  }
  else {
    delete root.dataset.growing;
  }

  const transition = document.startViewTransition(update);

  const grow = () => {
    if (!from) {
      return;
    }

    const { left, top, width, height } = from.getBoundingClientRect();
    const [x, y] = [left + width / 2, top + height / 2];
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 700, easing: "cubic-bezier(.45, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" },
    );
  };

  // It is skipped when another change follows, or when the page is not visible: the update is made anyway.
  transition.ready.then(grow, () => {});

  void transition.finished.finally(() => {
    if (current === latest) {
      delete root.dataset.growing;
    }
  });
}

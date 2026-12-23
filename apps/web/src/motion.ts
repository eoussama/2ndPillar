const reduced = matchMedia("(prefers-reduced-motion: reduce)");

/**
 * @description
 * Whether the visitor asked their device for less motion.
 *
 * @returns Whether they did.
 */
export const isStill = () => reduced.matches;

/**
 * @description
 * How far below the horizon the path of the sun goes at most, its highest point being 1 above it.
 */
const DEPTH = 0.62;

/**
 * @description
 * Turns a time into a number of hours.
 *
 * @param time The time (HH:MM).
 * @returns The number of hours since midnight.
 */
export function toHours(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);

  return hours + minutes / 60;
}

/**
 * @description
 * Gets how high the sun is, for the path it follows to be drawn: at the horizon at sunrise and
 * at sunset, and 1 above it halfway between them. It is a drawing, not an astronomical position.
 *
 * @param hour The number of hours since midnight.
 * @param sunrise When the sun rises, in hours.
 * @param sunset When it sets, in hours.
 * @returns The height, negative below the horizon.
 */
export function getHeight(hour: number, sunrise: number, sunset: number): number {
  const day = sunset - sunrise;

  if (hour >= sunrise && hour <= sunset) {
    return Math.sin(Math.PI * (hour - sunrise) / day);
  }

  // As steep as the day at the horizon, then flatter, for the night not to be a deep hole.
  const night = 24 - day;
  const height = night / day * Math.sin(Math.PI * ((hour - sunset + 24) % 24) / night);

  return -DEPTH * Math.tanh(height / DEPTH);
}

/**
 * @description
 * How far from the middle of the sun the time is written, in pixels.
 */
const GAP = 26;

/**
 * @description
 * How much farther it goes when there is no room that close, in pixels.
 */
const FARTHER = [0, 12, 24, 36, 48, 60];

/**
 * @description
 * How much room is kept around what is already there, in pixels.
 */
const MARGIN = 4;

/**
 * @description
 * Some room on the page, in pixels.
 */
export type TBox = { left: number; top: number; width: number; height: number };

/**
 * @description
 * Gets how much of a box is over another one.
 *
 * @param a The box.
 * @param b The other one.
 * @param margin How much larger the other one is taken for, on each side.
 * @returns The area they share.
 */
function getOverlap(a: TBox, b: TBox, margin: number): number {
  const width = Math.min(a.left + a.width, b.left + b.width + margin) - Math.max(a.left, b.left - margin);
  const height = Math.min(a.top + a.height, b.top + b.height + margin) - Math.max(a.top, b.top - margin);

  return Math.max(width, 0) * Math.max(height, 0);
}

/**
 * @description
 * Finds where to write something next to the sun without covering anything, or as little as
 * possible when there is no such place.
 *
 * @param label What to write, placed as if the sun was at its top left corner.
 * @param taken What not to cover.
 * @param width How wide the page is, none of it going past that.
 * @param isUp Whether the sun is up, the room being under its path by day and above it at night.
 * @returns How far to move it from the sun.
 */
export function findSpot(label: TBox, taken: TBox[], width: number, isUp: boolean): { x: number; y: number } {
  // From right in the middle to all the way to one side, a bit of the sun staying over it.
  const over = [0.5, 0.25, 0.75, 0, 1]
    .map(shift => (2 * shift - 1) * 16 - shift * label.width)
    .map(x => Math.max(Math.min(x, width - label.left - label.width), -label.left));

  // As high as the sun or so, for it to fit between a slope and what is under it.
  const next = [0.5, 0.3, 0.7, 0.15, 0.85].map(shift => -shift * label.height);

  const spots = FARTHER.flatMap((more) => {
    const [above, below] = [-GAP - label.height - more, GAP + more];
    const [before, after] = [-GAP - label.width - more, GAP + more];

    return [
      ...(isUp ? [below, above] : [above, below]).flatMap(y => over.map(x => ({ x, y }))),
      ...next.flatMap(y => [after, before].map(x => ({ x, y }))),
    ];
  });

  const costs = spots.map(({ x, y }) => {
    const box = { ...label, left: label.left + x, top: label.top + y };
    const outside = Math.max(-box.left, 0) + Math.max(box.left + box.width - width, 0);

    return taken.reduce((cost, other) => cost + getOverlap(box, other, MARGIN), outside * box.height);
  });

  return spots[costs.indexOf(Math.min(...costs))];
}

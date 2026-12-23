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

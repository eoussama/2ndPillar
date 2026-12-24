import type { TNullable } from "@eoussama/core";
import type { TCity, TCoordinates, TQibla } from "../types";



/**
 * @description
 * Position of the Kaaba.
 */
export const KAABA: Readonly<TCoordinates> = { latitude: 21.422487, longitude: 39.826206 };

/**
 * @description
 * Mean radius of Earth, in kilometers.
 */
const EARTH_RADIUS = 6371.0088;

/**
 * @description
 * Converts degrees to radians.
 *
 * @param degrees The angle, in degrees.
 * @returns The angle, in radians.
 */
function toRadians(degrees: number): number {
  return degrees * Math.PI / 180;
}

/**
 * @description
 * Gets the distance between two positions along
 * the surface of Earth, in kilometers.
 *
 * @param from The first position.
 * @param to The second position.
 * @returns The distance, in kilometers.
 */
export function getDistance(from: TCoordinates, to: TCoordinates): number {
  const latitude = toRadians(to.latitude - from.latitude);
  const longitude = toRadians(to.longitude - from.longitude);
  const a = Math.sin(latitude / 2) ** 2
    + Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(longitude / 2) ** 2;

  // Rounding errors can push antipodal positions slightly over 1.
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * @description
 * Gets the initial direction from a position to another along the
 * shortest path, in degrees clockwise from true north.
 *
 * @param from The position to leave from.
 * @param to The position to head to.
 * @returns The bearing, in degrees clockwise from the true north.
 */
export function getBearing(from: TCoordinates, to: TCoordinates): number {
  const longitude = toRadians(to.longitude - from.longitude);
  const start = toRadians(from.latitude);
  const end = toRadians(to.latitude);
  const y = Math.sin(longitude) * Math.cos(end);
  const x = Math.cos(start) * Math.sin(end) - Math.sin(start) * Math.cos(end) * Math.cos(longitude);

  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

/**
 * @description
 * Gets the direction of the Kaaba (Qibla) from a position,
 * in degrees clockwise from true north.
 *
 * @param from The position.
 * @returns The direction, in degrees clockwise from the true north.
 */
export function getQibla(from: TCoordinates): number {
  return getBearing(from, KAABA);
}

/**
 * @description
 * Describes the direction of the Kaaba from a position, along with its distance.
 *
 * @param coordinates The position.
 * @param city The city the position is the one of.
 * @returns The direction and the distance, rounded.
 */
export function toQibla(coordinates: TCoordinates, city: TNullable<TCity> = null): TQibla {
  return {
    city,
    coordinates,
    direction: Math.round(getQibla(coordinates) * 100) / 100,
    distance: Math.round(getDistance(coordinates, KAABA)),
  };
}

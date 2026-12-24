import type { TNullable } from "@eoussama/core";
import type { TCoordinates } from "./coordinates.type";
import type { TTranslation } from "./translation.type";



/**
 * @description
 * A city prayer times are published for.
 */
export type TCity = {

  /**
   * @description
   * Identifier of the city.
   */
  id: number;

  /**
   * @description
   * Name of the city, in Arabic, as published.
   */
  name: string;

  /**
   * @description
   * Names of the city.
   */
  names: TTranslation;

  /**
   * @description
   * Coordinates of the city, null when they are not known.
   */
  coordinates: TNullable<TCoordinates>;
};

/**
 * @description
 * A city along with how far it is from a position.
 */
export type TCityDistance = TCity & {

  /**
   * @description
   * Distance to the position, in kilometers,
   * null when the coordinates of the city are not known.
   */
  distance: TNullable<number>;
};

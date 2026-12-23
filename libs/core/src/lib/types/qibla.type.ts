import type { TNullable } from "@eoussama/core";
import type { TCity } from "./city.type";
import type { TCoordinates } from "./coordinates.type";



/**
 * @description
 * Direction of the Kaaba from a position.
 */
export type TQibla = {

  /**
   * @description
   * The city, null when coordinates were given instead.
   */
  city: TNullable<TCity>;

  /**
   * @description
   * The position the direction is given from.
   */
  coordinates: TCoordinates;

  /**
   * @description
   * Direction of the Kaaba, in degrees clockwise from true north.
   */
  direction: number;

  /**
   * @description
   * Distance to the Kaaba, in kilometers.
   */
  distance: number;
};

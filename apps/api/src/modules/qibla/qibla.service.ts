import type { TCity, TCoordinates, TQibla } from "@2ndpillar/core";
import type { TNullable } from "@eoussama/core";
import { getDistance, getQibla, KAABA } from "@2ndpillar/core";
import { Injectable, NotFoundException } from "@nestjs/common";
import { TimingsService } from "../timings";



/**
 * @description
 * Gets the direction of the Kaaba.
 */
@Injectable()
export class QiblaService {
  // #region Constructor

  constructor(private readonly timingsService: TimingsService) { }

  // #endregion

  // #region Methods

  /**
   * @description
   * Gets the direction of the Kaaba from a position.
   *
   * @param coordinates The position.
   * @param city The city the position is the one of.
   * @returns The direction and the distance.
   */
  get(coordinates: TCoordinates, city: TNullable<TCity> = null): TQibla {
    return {
      city,
      coordinates,
      direction: Math.round(getQibla(coordinates) * 100) / 100,
      distance: Math.round(getDistance(coordinates, KAABA)),
    };
  }

  /**
   * @description
   * Gets the direction of the Kaaba from a city.
   *
   * @param id The identifier of the city.
   * @returns The direction and the distance.
   * @throws {NotFoundException} When the city does not exist or its coordinates are not known.
   */
  async getFromCity(id: number): Promise<TQibla> {
    const city = await this.timingsService.getCity(id);

    if (!city.coordinates) {
      throw new NotFoundException(`The coordinates of city ${id} are not known`);
    }

    return this.get(city.coordinates, city);
  }

  // #endregion
}

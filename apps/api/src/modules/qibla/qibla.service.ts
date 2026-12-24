import type { TQibla } from "@2ndpillar/core";
import { toQibla } from "@2ndpillar/core";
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

    return toQibla(city.coordinates, city);
  }

  // #endregion
}

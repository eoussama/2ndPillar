import type { TIndex } from "../core";
import { Injectable } from "@nestjs/common";
import { settings } from "../core";



/**
 * @description
 * Describes the API.
 */
@Injectable()
export class AppService {
  // #region Methods

  /**
   * @description
   * Gets what the API is.
   *
   * @returns The index of the API.
   */
  index(): TIndex {
    return {
      description: "إِنَّ ٱلصَّلَوٰةَ كَانَتۡ عَلَى ٱلۡمُؤۡمِنِينَ كِتَٰبٗا مَّوۡقُوتٗا",
      version: settings.version,
      home: "https://github.com/eoussama/2ndPillar",
      name: "The Second Pillar",
    };
  }

  // #endregion
}

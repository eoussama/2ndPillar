import type { TTimings } from "./timings.type";
import type { TTranslation } from "./translation.type";



/**
 * @description
 * A prayer of a specific day, or its sunrise.
 */
export type TDayTime = {

  /**
   * @description
   * Identifier of the prayer, or `sunrise`.
   */
  id: keyof TTimings | "sunrise";

  /**
   * @description
   * Its name on that day, as the Friday prayer replaces the Dhuhr.
   */
  name: TTranslation;

  /**
   * @description
   * Its time (HH:MM).
   */
  time: string;
};

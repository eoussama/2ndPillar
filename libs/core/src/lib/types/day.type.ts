import type { TTranslation } from "./translation.type";



/**
 * @description
 * Day of the month.
 */
export type TDay = {

  /**
   * @description
   * Day of the week, from 0 (Sunday) to 6 (Saturday).
   */
  weekDay: number;

  /**
   * @description
   * Day of the month.
   */
  monthDay: number;

  /**
   * @description
   * Name of the day.
   */
  name: TTranslation;
};

import { TTranslation } from "./translation.type"

/**
 * @description
 * Day of the month.
 */
export type TDay = {

  /**
   * @description
   * Day of the week.
   */
  weekDay: number

  /**
   * @description
   * Day of the month.
   */
  monthDay: number

  /**
   * @description
   * Name of the day.
   */
  name: TTranslation
}
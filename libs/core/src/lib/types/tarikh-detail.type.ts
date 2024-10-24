import { TDay } from "./day.type"
import { TMonth } from "./month.type"

/**
 * @description
 * Tarikh (Hijri and Gregorian) for a specific date.
 */
export type TTarikhDetail = {

  /**
   * @description
   * Year.
   */
  year: number

  /**
   * @description
   * Month.
   */
  month: TMonth

  /**
   * @description
   * Day of the month.
   */
  day: TDay
}
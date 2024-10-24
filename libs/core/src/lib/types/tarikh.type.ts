import { TTarikhDetail } from "./tarikh-detail.type"

/**
 * @description
 * Tarikh (Hijri and Gregorian) for a specific date.
 */
export type TTarikh = {

  /**
   * @description
   * Unix timestamp.
   */
  timestamp: number

  /**
   * @description
   * Hijri date.
   */
  hijri: TTarikhDetail

  /**
   * @description
   * Gregorian date.
   */
  gregorian: TTarikhDetail
}
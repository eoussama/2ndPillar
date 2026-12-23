import type { TTarikhDetail } from "./tarikh-detail.type";



/**
 * @description
 * Tarikh (Hijri and Gregorian) for a specific date.
 */
export type TTarikh = {

  /**
   * @description
   * Unix timestamp (seconds) of the date at midnight UTC.
   */
  timestamp: number;

  /**
   * @description
   * Whether the Hijri date was calculated rather than taken
   * from an officially announced month start.
   */
  estimated: boolean;

  /**
   * @description
   * Hijri date.
   */
  hijri: TTarikhDetail;

  /**
   * @description
   * Gregorian date.
   */
  gregorian: TTarikhDetail;
};

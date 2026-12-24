import type { TTarikh } from "./tarikh.type";



/**
 * @description
 * Why a day is one to fast: `white` stands for the 13th, the 14th and the 15th of a Hijri month,
 * the nights of which the moon is full.
 */
export type TFastingReason = "arafah" | "ashura" | "monday" | "thursday" | "white";

/**
 * @description
 * A day it is recommended to fast.
 */
export type TFastingDay = {

  /**
   * @description
   * Date of the day.
   */
  date: TTarikh;

  /**
   * @description
   * Why it is one, from what comes once a year to what comes every week.
   */
  reasons: TFastingReason[];
};

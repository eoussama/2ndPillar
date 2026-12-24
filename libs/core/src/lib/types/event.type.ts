import type { TTarikh } from "./tarikh.type";

import type { TTranslation } from "./translation.type";



/**
 * @description
 * A notable date of the Islamic calendar.
 */
export type TEvent = {

  /**
   * @description
   * Identifier of the event.
   */
  id: string;

  /**
   * @description
   * Name of the event.
   */
  name: TTranslation;

  /**
   * @description
   * Date of the event.
   */
  date: TTarikh;

  /**
   * @description
   * Number of days left until the event,
   * negative when it has already passed.
   */
  daysLeft: number;
};

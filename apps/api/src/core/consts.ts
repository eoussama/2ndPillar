import { HIJRI_MAX_YEAR, HIJRI_MIN_YEAR } from "@2ndpillar/core";



/**
 * @description
 * Pattern of the dates the API accepts.
 */
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * @description
 * Message sent back when a date is not formatted as expected.
 */
export const DATE_MESSAGE = "$property must be formatted as YYYY-MM-DD";

/**
 * @description
 * Message sent back when a date falls out of the supported range.
 */
export const RANGE_MESSAGE = `Only Hijri years ${HIJRI_MIN_YEAR} to ${HIJRI_MAX_YEAR} are supported`;

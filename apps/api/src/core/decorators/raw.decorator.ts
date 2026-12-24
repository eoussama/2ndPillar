import { SetMetadata } from "@nestjs/common";



/**
 * @description
 * Key of the metadata telling that a route is not wrapped.
 */
export const RAW_KEY = "raw";

/**
 * @description
 * Sends what a route returns as is, without the response wrapper.
 *
 * @returns The decorator.
 */
export const Raw = () => SetMetadata(RAW_KEY, true);

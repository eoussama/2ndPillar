import type { VersioningOptions } from "@nestjs/common";
import { VersioningType } from "@nestjs/common";
import { settings } from "./settings.config";



/**
 * @description
 * Gets how the routes are versioned.
 *
 * @returns The versioning options.
 */
export const getVersionConfig: () => VersioningOptions = () => ({
  type: VersioningType.URI,
  defaultVersion: settings.version,
});

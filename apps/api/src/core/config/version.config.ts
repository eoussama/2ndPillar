import { VersioningOptions, VersioningType } from "@nestjs/common";

export const getVersionConfig: () => VersioningOptions = () => ({
  type: VersioningType.URI,
  defaultVersion: process.env.API_VERSION
});
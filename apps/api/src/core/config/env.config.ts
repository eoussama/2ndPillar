import { ConfigModuleOptions } from "@nestjs/config";

export const getEnvConfig: () => ConfigModuleOptions = () => ({
  isGlobal: true
});
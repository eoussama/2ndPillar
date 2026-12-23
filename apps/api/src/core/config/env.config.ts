import type { ConfigModuleOptions } from "@nestjs/config";
import process from "node:process";



/**
 * @description
 * Gets how the environment is loaded.
 *
 * @returns The options of the configuration module.
 */
export const getEnvConfig: () => ConfigModuleOptions = () => ({
  isGlobal: true,

  // Tests do not depend on the configuration of whoever runs them.
  ignoreEnvFile: process.env.NODE_ENV === "test",
});

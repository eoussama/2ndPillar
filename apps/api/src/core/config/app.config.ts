import { INestApplication } from "@nestjs/common";

import { setupDocs } from "./docs.config";
import { getVersionConfig } from "./version.config";

/**
 * @description
 * Configures the application.
 *
 * @param app The application.
 */
export const setupApp: (app: INestApplication) => void = app => {
  app.enableCors();
  app.enableVersioning(getVersionConfig());
  app.setGlobalPrefix(process.env.API_PREFIX);

  setupDocs(app);
};

import type { NestExpressApplication } from "@nestjs/platform-express";
import compression from "compression";
import helmet from "helmet";
import { setupDocs } from "./docs.config";
import { settings } from "./settings.config";
import { getVersionConfig } from "./version.config";



/**
 * @description
 * Path of the health check, which is neither prefixed nor versioned.
 */
export const HEALTH_PATH = "healthz";

/**
 * @description
 * Configures the application.
 *
 * @param app The application.
 */
export function setupApp(app: NestExpressApplication): void {
  const proxies = settings.trustedProxies;

  if (proxies !== null) {
    app.set("trust proxy", proxies);
  }

  app.use(helmet({
    // The API only serves data, the documentation page sets its own policy.
    contentSecurityPolicy: {
      useDefaults: false,
      directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    },
    // Anyone can use the API from their own website.
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }));

  app.use(compression());
  app.enableCors({ origin: "*", methods: ["GET", "HEAD"], maxAge: 86_400 });
  app.enableVersioning(getVersionConfig());
  app.setGlobalPrefix(settings.prefix, { exclude: [HEALTH_PATH] });
  app.enableShutdownHooks();

  setupDocs(app);
}

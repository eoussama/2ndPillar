import type { NestExpressApplication } from "@nestjs/platform-express";
import process from "node:process";
import { toError } from "@eoussama/core";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app/app.module";
import { getDocsPath, settings, setupApp } from "./core";
import { CacheService } from "./modules";



async function bootstrap(): Promise<void> {
  // Every route is a GET one, there is no body to parse.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });

  try {
    await app.get(CacheService).connect();
  }
  catch (error) {
    Logger.error(`Redis is needed to start, set REDIS_URL to reach it: ${toError(error).message}`, "Bootstrap");
    await app.close();

    return process.exit(1);
  }

  setupApp(app);
  await app.listen(settings.port);

  const base = `http://localhost:${settings.port}`;

  Logger.log(`🚀 Application is running on: ${base}/${settings.prefix}/v${settings.version}`, "Bootstrap");
  Logger.log(`📖 Documentation is available on: ${base}${getDocsPath()}`, "Bootstrap");
}

void bootstrap();

import type { NestExpressApplication } from "@nestjs/platform-express";
import type { AddressInfo } from "node:net";
import process from "node:process";
import { Test } from "@nestjs/testing";
import { ThrottlerStorage, ThrottlerStorageService } from "@nestjs/throttler";
import { MemoryCacheService } from "./cache.fixture";



/**
 * @description
 * Starts the application on a random port, with nothing
 * but Redis and the history being replaced by the memory.
 *
 * @param env The variables of the environment.
 * @returns The application, the cache it uses and its address.
 */
export async function startApp(env: Record<string, string> = {}) {
  Object.assign(process.env, { API_PREFIX: "api", API_VERSION: "1", API_DOCS_PATH: "docs", HISTORY_PATH: ":memory:", ...env });

  // The environment has to be set before the application is loaded.
  const { AppModule } = await import("../app/app.module");
  const { setupApp } = await import("../core");
  const { CacheService } = await import("../modules");

  const cache = new MemoryCacheService();
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CacheService)
    .useValue(cache)
    .overrideProvider(ThrottlerStorage)
    .useValue(new ThrottlerStorageService())
    .compile();

  const app = module.createNestApplication<NestExpressApplication>({ bodyParser: false });

  setupApp(app);
  await app.listen(0, "127.0.0.1");

  return { app, cache, url: `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}` };
}

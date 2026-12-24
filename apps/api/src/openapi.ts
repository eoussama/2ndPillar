import type { NestExpressApplication } from "@nestjs/platform-express";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app/app.module";
import { getDocsDocument, getDocsPage, setupApp } from "./core";



/**
 * Writes the OpenAPI document along with its Scalar API reference, to publish them as a
 * static website. Neither listens for requests nor connects to Redis.
 *
 * VITE_API_URL=https://api.example.com node dist/apps/api/openapi.js --out dist/docs
 *
 * The address of the API is the one the website is built with.
 *
 * @returns A promise that resolves once the files are written.
 */
async function generate(): Promise<void> {
  const { values: { out } } = parseArgs({
    args: process.argv.slice(2),
    options: { out: { type: "string", default: "dist/docs" } },
  });

  // The website takes `/` for the address it is served from, just like an empty one.
  const address = process.env.VITE_API_URL;
  const server = address && address !== "/" ? address : undefined;
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ["error", "warn"] });

  setupApp(app);

  const document = getDocsDocument(app, server);
  const { page } = getDocsPage(`${document.info.title} — API reference`, "./openapi.json", server);

  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "openapi.json"), `${JSON.stringify(document, null, 2)}\n`);
  writeFileSync(join(out, "index.html"), page);

  await app.close();
}

generate().catch((error) => {
  console.error(error);
  process.exit(1);
});

import type { NestExpressApplication } from "@nestjs/platform-express";
import type { OpenAPIObject } from "@nestjs/swagger";
import type { Express } from "express";
import { createHash } from "node:crypto";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { settings } from "./settings.config";



/**
 * @description
 * The Scalar API reference, pinned along with the hash of its content so that a
 * compromised release can never run on the page. See CONTRIBUTING.md to upgrade it.
 */
const SCALAR = {
  url: "https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.89.0/dist/browser/standalone.js",
  integrity: "sha384-xe2T/vWpnA8/GyHv6E94/qAF/Ajwj9UzVI2Q5fRon0voFzu5RRIIc+3+XDsFp5zB",
};

/**
 * @description
 * Escapes what is written within the documentation page.
 *
 * @param value The value to escape.
 * @returns The escaped text.
 */
function escape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * @description
 * Gets the path the documentation is served at.
 *
 * @returns The path, starting with a slash.
 */
export function getDocsPath(): string {
  return `/${settings.prefix}/${settings.docsPath}`;
}

/**
 * @description
 * Generates the OpenAPI document of the API.
 *
 * @param app The application.
 * @param server The base URL of the API, wherever the document is served from when there is none.
 * @returns The OpenAPI document.
 */
export function getDocsDocument(app: NestExpressApplication, server?: string): OpenAPIObject {
  const builder = new DocumentBuilder()
    .setTitle("The Second Pillar")
    .setDescription([
      "Hijri dates, the Islamic calendar and the prayer times of Morocco, free of ads and tracking.",
      "Prayer times and Hijri month starts are those published by the Moroccan Ministry of Habous and Islamic Affairs.",
      "Every response is wrapped as `{ success, error, result }`, besides the calendar feeds and the health check.",
      "No key is needed. Requests are limited per address, and responses can be cached for as long as their `Cache-Control` says.",
    ].join("\n\n"))
    .setVersion(settings.release)
    .setLicense("MIT", "https://opensource.org/license/mit")
    .setExternalDoc("GitHub", "https://github.com/eoussama/2ndPillar")
    .addTag("General", "About the API.")
    .addTag("Date", "Hijri and Gregorian dates, conversions and notable dates.")
    .addTag("Calendar", "The Islamic calendar.")
    .addTag("Timings", "Prayer times of the cities of Morocco.")
    .addTag("Calendar feeds", "Calendars to subscribe to from iOS, Android, or any other calendar application.")
    .addTag("Qibla", "Direction of the Kaaba.");

  if (server) {
    builder.addServer(server);
  }

  return SwaggerModule.createDocument(app, builder.build());
}

/**
 * @description
 * Gets the page rendering the Scalar API reference of an OpenAPI document,
 * along with the content security policy to serve it with.
 *
 * @param title The title of the page.
 * @param url The URL of the OpenAPI document.
 * @param server The base URL of the API, when it is not the one serving the page.
 * @returns The page, along with the content security policy it needs.
 */
export function getDocsPage(title: string, url: string, server?: string): { page: string; policy: string } {
  const configuration = {
    url,

    // No promotion, no assistant, no tracking, no third-party fonts.
    showDeveloperTools: "never",
    agent: { disabled: true },
    telemetry: false,
    withDefaultFonts: false,
  };

  const cdn = settings.docsCdn || SCALAR.url;
  const integrity = settings.docsCdn ? "" : ` integrity="${SCALAR.integrity}" crossorigin="anonymous"`;
  const script = `Scalar.createApiReference('#app', ${JSON.stringify(configuration).replace(/</g, "\\u003c")});`;
  const hash = createHash("sha256").update(script).digest("base64");

  const policy = [
    "default-src 'none'",
    `script-src 'sha256-${hash}' ${new URL(cdn, "https://localhost").origin === "https://localhost" ? "'self'" : cdn}`,
    "style-src 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${server ? ` ${new URL(server).origin}` : ""}`,
    "worker-src blob:",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");

  const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta http-equiv="Content-Security-Policy" content="${escape(policy)}" />
    <title>${escape(title)}</title>
    <link rel="icon" href="data:," />
  </head>
  <body>
    <div id="app"></div>
    <script src="${escape(cdn)}"${integrity}></script>
    <script>${script}</script>
  </body>
</html>
`;

  return { page, policy };
}

/**
 * @description
 * Serves the OpenAPI document along with its Scalar API reference.
 * Has to be called once the prefix and the versioning are set.
 *
 * @param app The application.
 */
export function setupDocs(app: NestExpressApplication): void {
  const path = getDocsPath();
  const url = `${path}/openapi.json`;
  const document = getDocsDocument(app);
  const { page, policy } = getDocsPage(`${document.info.title} — API reference`, url);
  const server: Express = app.getHttpAdapter().getInstance();

  server.get(url, (_request, response) => {
    response.setHeader("Cache-Control", "public, max-age=3600").json(document);
  });

  server.get(path, (_request, response) => {
    response
      .setHeader("Cache-Control", "public, max-age=3600")
      .setHeader("Content-Security-Policy", `${policy}; frame-ancestors 'none'`)
      .type("html")
      .send(page);
  });
}

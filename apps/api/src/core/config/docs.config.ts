import { INestApplication } from "@nestjs/common";
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from "@nestjs/swagger";

/**
 * @description
 * Where the Scalar API reference is loaded from by default.
 */
const SCALAR_CDN = 'https://cdn.jsdelivr.net/npm/@scalar/api-reference@1';

/**
 * @description
 * Escapes what is written within the documentation page.
 *
 * @param value The value to escape.
 */
const escape: (value: string) => string = value => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

/**
 * @description
 * Gets the path the documentation is served at.
 */
export const getDocsPath: () => string = () => {
  const segments = [process.env.API_PREFIX, process.env.API_DOCS_PATH || 'docs'];

  return `/${segments.filter(Boolean).join('/')}`;
};

/**
 * @description
 * Generates the OpenAPI document of the API.
 *
 * @param app The application.
 */
export const getDocsDocument: (app: INestApplication) => OpenAPIObject = app => {
  const config = new DocumentBuilder()
    .setTitle('The Second Pillar')
    .setDescription([
      'Hijri dates, the Islamic calendar and the prayer times of Morocco, free of ads and tracking.',
      'Prayer times and Hijri month starts are those published by the Moroccan Ministry of Habous and Islamic Affairs.',
      'Every response is wrapped as `{ success, error, result }`.'
    ].join('\n\n'))
    .setVersion(process.env.API_VERSION ?? '1')
    .setLicense('MIT', 'https://opensource.org/license/mit')
    .setExternalDoc('GitHub', 'https://github.com/eoussama/2ndPillar')
    .addTag('General', 'About the API.')
    .addTag('Date', 'Hijri and Gregorian dates, conversions and notable dates.')
    .addTag('Calendar', 'The Islamic calendar.')
    .addTag('Timings', 'Prayer times of the cities of Morocco.')
    .build();

  return SwaggerModule.createDocument(app, config);
};

/**
 * @description
 * Gets the page rendering the Scalar API reference of an OpenAPI document.
 *
 * @param title The title of the page.
 * @param url The URL of the OpenAPI document.
 */
export const getDocsPage: (title: string, url: string) => string = (title, url) => {
  const configuration = {
    url,

    // No promotion, no assistant, no tracking.
    showDeveloperTools: 'never',
    agent: { disabled: true },
    telemetry: false
  };

  return `<!doctype html>
<html>
  <head>
    <title>${escape(title)}</title>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body>
    <div id="app"></div>
    <script src="${escape(process.env.API_DOCS_CDN || SCALAR_CDN)}"></script>
    <script>
      Scalar.createApiReference('#app', ${JSON.stringify(configuration).replace(/</g, '\\u003c')});
    </script>
  </body>
</html>
`;
};

/**
 * @description
 * Serves the OpenAPI document along with its Scalar API reference.
 * Has to be called once the prefix and the versioning are set.
 *
 * @param app The application.
 */
export const setupDocs: (app: INestApplication) => void = app => {
  const path = getDocsPath();
  const url = `${path}/openapi.json`;
  const document = getDocsDocument(app);
  const page = getDocsPage(`${document.info.title} — API reference`, url);
  const httpAdapter = app.getHttpAdapter();

  httpAdapter.get(url, (_request, response) => httpAdapter.reply(response, document, 200));

  httpAdapter.get(path, (_request, response) => {
    httpAdapter.setHeader(response, 'Content-Type', 'text/html; charset=utf-8');
    httpAdapter.reply(response, page, 200);
  });
};

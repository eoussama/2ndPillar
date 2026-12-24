import type { Plugin } from "vite";



/**
 * @description
 * Only lets the page load what comes from the website and from the API, and has browsers reach
 * the API while they load the rest of the page when it is somewhere else.
 *
 * @param api The address of the API, empty or `/` when it is the one of the website.
 * @param isBuild Whether it is about the build: the development server could not work with it.
 * @returns The plugin.
 */
export function policy(api: string, isBuild: boolean): Plugin {
  const origin = /^\/?$/.test(api) ? undefined : new URL(api).origin;

  const rules = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "font-src 'self' data:",
    "img-src 'self' data:",
    `connect-src ${origin ?? "'self'"}`,
    "base-uri 'none'",
    "form-action 'none'",
    "manifest-src 'self'",
  ].join("; ");

  const tags = [
    `<meta http-equiv="Content-Security-Policy" content="${rules}" />`,
    ...origin ? [`<link rel="preconnect" href="${origin}" crossorigin />`] : [],
  ];

  return {
    name: "2ndpillar:policy",
    transformIndexHtml: html => html.replace("<!-- policy -->", isBuild ? tags.join("\n    ") : ""),
  };
}

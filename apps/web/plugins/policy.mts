import type { Plugin } from "vite";



/**
 * @description
 * Only lets the page load what comes from the website and from the API.
 *
 * @param api The address of the API, empty or `/` when it is the one of the website.
 * @param secure Whether to add the content security policy, which the development server
 * could not work with.
 * @returns The plugin.
 */
export function policy(api: string, secure: boolean): Plugin {
  const rules = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "font-src 'self' data:",
    "img-src 'self' data:",
    `connect-src ${/^\/?$/.test(api) ? "'self'" : new URL(api).origin}`,
    "base-uri 'none'",
    "form-action 'none'",
    "manifest-src 'self'",
  ].join("; ");

  return {
    name: "2ndpillar:policy",
    transformIndexHtml: html => html.replace("<!-- policy -->", secure ? `<meta http-equiv="Content-Security-Policy" content="${rules}" />` : ""),
  };
}

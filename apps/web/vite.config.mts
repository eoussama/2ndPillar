import type { Plugin } from "vite";
import { join } from "node:path";
import process from "node:process";
import { defineConfig, loadEnv } from "vite";
import { STRINGS } from "./src/i18n/strings.ts";



/**
 * @description
 * Escapes a text to put it into the page.
 *
 * @param value The text.
 * @returns The escaped text.
 */
function escape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * @description
 * Gets what the content security policy calls the API.
 *
 * @param api The address of the API, `/` when it is the one of the website.
 * @returns The source.
 */
function getSource(api: string): string {
  if (api === "/") {
    return "'self'";
  }

  return api ? new URL(api).origin : "'none'";
}

/**
 * @description
 * Fills the page with its English texts, for it to be readable before (and without) its
 * script, and only lets it load what comes from the website and from the API.
 *
 * @param api The address of the API.
 * @param secure Whether to add the content security policy, which the development server
 * could not work with.
 * @returns The plugin.
 */
function page(api: string, secure: boolean): Plugin {
  const policy = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "font-src 'self' data:",
    "img-src 'self' data:",
    `connect-src ${getSource(api)}`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");

  return {
    name: "2ndpillar:page",
    transformIndexHtml: html => html
      .replace(/(data-t="([^"]+)"[^>]*>)(?=<\/)/g, (_, tag: string, key: string) => {
        const text = STRINGS.en[key as keyof typeof STRINGS.en];

        if (text === undefined) {
          throw new Error(`There is no text for "${key}"`);
        }

        return `${tag}${escape(text)}`;
      })
      .replace("<!-- policy -->", secure ? `<meta http-equiv="Content-Security-Policy" content="${policy}" />` : ""),
  };
}

export default defineConfig(({ command, mode }) => {
  const root = import.meta.dirname;
  const api = loadEnv(mode, root).VITE_API_URL ?? "";

  if (command === "build" && !api) {
    console.warn("VITE_API_URL is not set: the page will only introduce the project.");
  }

  return {
    root,

    // Works from any path: the root of a domain, or the folder of a GitHub Pages project.
    base: "./",
    cacheDir: join(root, "../../node_modules/.vite"),
    plugins: [page(api, command === "build")],
    resolve: { tsconfigPaths: true },

    // The development server passes requests on to the API, for a phone to only need its address.
    server: { proxy: { "/api": `http://localhost:${process.env.API_PORT || 3000}` } },
    build: {
      outDir: join(root, "../../dist/apps/web"),
      emptyOutDir: true,
      modulePreload: { polyfill: false },
    },
  };
});

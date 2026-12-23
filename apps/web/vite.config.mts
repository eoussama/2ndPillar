import type { Plugin } from "vite";
import { join } from "node:path";
import process from "node:process";
import solid from "@solidjs/vite-plugin";
import { defineConfig, loadEnv } from "vite";



/**
 * @description
 * Only lets the page load what comes from the website and from the API.
 *
 * @param api The address of the API, empty or `/` when it is the one of the website.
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
    `connect-src ${/^\/?$/.test(api) ? "'self'" : new URL(api).origin}`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");

  return {
    name: "2ndpillar:page",
    transformIndexHtml: html => html.replace("<!-- policy -->", secure ? `<meta http-equiv="Content-Security-Policy" content="${policy}" />` : ""),
  };
}

export default defineConfig(({ command, mode }) => {
  const root = import.meta.dirname;
  const api = loadEnv(mode, root).VITE_API_URL ?? "";

  return {
    root,

    // Works from any path: the root of a domain, or the folder of a GitHub Pages project.
    base: "./",
    cacheDir: join(root, "../../node_modules/.vite"),
    plugins: [solid(), page(api, command === "build")],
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

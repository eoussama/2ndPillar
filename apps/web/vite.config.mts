import type { Plugin } from "vite";
import { createHash } from "node:crypto";
import { globSync, readFileSync, writeFileSync } from "node:fs";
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
    "manifest-src 'self'",
  ].join("; ");

  return {
    name: "2ndpillar:page",
    transformIndexHtml: html => html.replace("<!-- policy -->", secure ? `<meta http-equiv="Content-Security-Policy" content="${policy}" />` : ""),
  };
}

/**
 * @description
 * Tells the worker which files the page needs to open without a connection. The fonts are not among
 * them, as only some are used, and neither are the images the page does not show.
 *
 * @param folder Where the website is built.
 * @returns The plugin.
 */
function offline(folder: string): Plugin {
  return {
    name: "2ndpillar:offline",
    apply: "build",
    enforce: "post",
    writeBundle() {
      const worker = join(folder, "worker.js");
      const files = globSync(["index.html", "theme.js", "icon.png", "assets/*.{js,css,webp}"], { cwd: folder }).map(file => file.replaceAll("\\", "/")).sort();
      const hash = createHash("sha256");

      files.forEach(file => hash.update(file).update(readFileSync(join(folder, file))));

      const known = { files: files.map(file => file === "index.html" ? "./" : file), version: hash.digest("hex").slice(0, 12) };

      writeFileSync(worker, `Object.assign(self, ${JSON.stringify(known)});\n${readFileSync(worker, "utf8")}`);
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const root = import.meta.dirname;
  const outDir = join(root, "../../dist/apps/web");
  const api = loadEnv(mode, root).VITE_API_URL ?? "";

  return {
    root,

    // Works from any path: the root of a domain, or the folder of a GitHub Pages project.
    base: "./",
    cacheDir: join(root, "../../node_modules/.vite"),
    plugins: [solid(), page(api, command === "build"), offline(outDir)],
    resolve: { tsconfigPaths: true },

    // The development server passes requests on to the API, for a phone to only need its address.
    server: { proxy: { "/api": `http://localhost:${process.env.API_PORT || 3000}` } },
    build: {
      outDir,
      emptyOutDir: true,
      modulePreload: { polyfill: false },
      rolldownOptions: {
        input: { index: join(root, "index.html"), worker: join(root, "src/worker.ts") },

        // The worker only goes by its address, which also is what it has a say in.
        output: { entryFileNames: ({ name }) => name === "worker" ? "worker.js" : "assets/[name]-[hash].js" },
      },
    },
  };
});

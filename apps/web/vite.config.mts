import { join } from "node:path";
import process from "node:process";
import solid from "@solidjs/vite-plugin";
import { defineConfig, loadEnv } from "vite";
import { offline } from "./plugins/offline.mts";
import { pages } from "./plugins/pages.mts";
import { policy } from "./plugins/policy.mts";



/**
 * @description
 * Address of the website, which search engines are given.
 */
const SITE = "https://2ndpillar.ouss.es";

export default defineConfig(({ command, mode }) => {
  const root = import.meta.dirname;
  const outDir = join(root, "../../dist/apps/web");
  const { VITE_API_URL = "", VITE_SITE_URL } = loadEnv(mode, root);

  return {
    root,

    // Works from any path: the root of a domain, or the folder of a GitHub Pages project.
    base: "./",
    cacheDir: join(root, "../../node_modules/.vite"),
    plugins: [solid(), policy(VITE_API_URL, command === "build"), pages(outDir, VITE_SITE_URL || SITE), offline(outDir)],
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

import type { Plugin } from "vite";
import { createHash } from "node:crypto";
import { globSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";



/**
 * @description
 * Tells the worker which files the page needs to open without a connection. The fonts are not among
 * them, as only some are used, and neither are the images the page does not show.
 *
 * @param folder Where the website is built.
 * @returns The plugin.
 */
export function offline(folder: string): Plugin {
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

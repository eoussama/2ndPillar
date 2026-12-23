import type { THijriAnchor } from "@2ndpillar/core";
import { parseGregorianDate } from "@2ndpillar/core";



/**
 * @description
 * Parses the Hijri month starts announced by the Ministry of Habous,
 * a script assigning them to `window.HIJRI`.
 *
 * Entries that do not have the expected shape are skipped.
 *
 * @param source The content of the script.
 * @returns The announced month starts.
 */
export function parseHijri(source: string): THijriAnchor[] {
  const code = (source ?? "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");

  const anchors: THijriAnchor[] = [];

  for (const [entry] of code.matchAll(/\{[^{}]*\}/g)) {
    const start = /\bdebut\s*:\s*['"](\d{4}-\d{2}-\d{2})['"]/.exec(entry)?.[1];
    const month = parseInt(/\bmois\s*:\s*(\d+)/.exec(entry)?.[1] ?? "", 10);
    const year = parseInt(/\bannee\s*:\s*(\d+)/.exec(entry)?.[1] ?? "", 10);
    const length = parseInt(/\bduree\s*:\s*(\d+)/.exec(entry)?.[1] ?? "", 10);

    const valid = start !== undefined
      && parseGregorianDate(start) !== null
      && month >= 1
      && month <= 12
      && year >= 1;

    if (valid) {
      anchors.push({
        year,
        month,
        start,
        length: length === 29 || length === 30 ? length : null,
      });
    }
  }

  return anchors.sort((a, b) => a.start.localeCompare(b.start));
}

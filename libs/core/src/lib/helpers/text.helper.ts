/**
 * @description
 * Simplifies a text so that it can be searched for no matter how it is
 * spelled: case, accents, Arabic diacritics and letter variants,
 * hyphens and apostrophes are all ignored.
 *
 * @param value The text to simplify.
 * @returns The text to compare.
 */
export function normalizeText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\p{M}ـ]/gu, "")
    .replace(/ٱ/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/['’`ʿʾ]/g, "")
    .replace(/[-\s]+/g, " ")
    .trim()
    .toLowerCase();
}

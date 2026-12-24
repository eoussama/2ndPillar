/**
 * @description
 * Turns the name of a city into a part of an address: `Khémisset` into `khemisset`.
 *
 * @param name The name.
 * @returns The part of the address, which is empty when the name is not in Latin letters.
 */
export function toSlug(name: string): string {
  return name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z\d]+/g, "-").replace(/^-|-$/g, "");
}

/**
 * @description
 * Gets where the page of a city is, from the root of the website. The one in Arabic goes by the
 * English name: addresses in Arabic letters are unreadable once they are copied.
 *
 * @param lang The language of the page, one of those cities have a name in.
 * @param names The names of the city.
 * @returns The path, undefined when the city has no page.
 */
export function getCityPath(lang: "ar" | "en" | "es" | "fr", names: Record<"en" | "es" | "fr", string>): string | undefined {
  const slug = toSlug(names[lang === "ar" ? "en" : lang]);

  return slug ? `${lang}/${slug}/` : undefined;
}

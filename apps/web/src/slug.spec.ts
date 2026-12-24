import { CITIES } from "@2ndpillar/adhan";
import { getCityPath, toSlug } from "./slug";



describe("slug", () => {
  it.each([
    ["Tanger", "tanger"],
    ["Khémisset", "khemisset"],
    ["Sidi Yahya du Gharb", "sidi-yahya-du-gharb"],
    ["Aït Ben-Haddou (centre)", "ait-ben-haddou-centre"],
    ["M’diq", "m-diq"],
    ["Zone 51", "zone-51"],
    ["طنجة", ""],
  ])("should turn %s into a part of an address", (name, slug) => {
    expect(toSlug(name)).toEqual(slug);
  });

  it.each(["ar", "en", "es", "fr"] as const)("should lead to a single city in %s", (lang) => {
    const paths = Object.values(CITIES).map(city => getCityPath(lang, city));

    expect(new Set(paths).size).toEqual(paths.length);
    expect(paths.filter(path => !path || !/^\w\w\/[a-z\d]+(?:-[a-z\d]+)*\/$/.test(path))).toEqual([]);
  });

  it("should not lead anywhere for a city that only has an Arabic name", () => {
    expect(getCityPath("fr", { en: "مدينة", es: "مدينة", fr: "مدينة" })).toBeUndefined();
  });
});

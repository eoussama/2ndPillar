import type { TPageLanguage } from ".";
import { Language } from "@2ndpillar/core";
import { formatDuration, formatNumber, formatUnit, getDirection, isLanguage, pickLanguage, STRINGS, toApiLanguage, translate } from ".";



// What keeps a quantity on the same line as its unit.
const NBSP = "\u00A0";

const languages: TPageLanguage[] = [Language.Arabic, "ary", Language.English, Language.Spanish, Language.French];

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe("i18n", () => {
  it("should have the same placeholders in every language", () => {
    for (const lang of ["ar", "ary", "es", "fr"] as const) {
      for (const [key, text] of Object.entries(STRINGS.en)) {
        const translation = STRINGS[lang][key as keyof typeof STRINGS.en];

        expect({ key, placeholders: placeholders(translation) }).toEqual({ key, placeholders: placeholders(text) });
        expect(translation.trim()).not.toEqual("");
      }
    }
  });

  it("should pick the first supported language", () => {
    expect(pickLanguage(["de-DE", "fr-MA", "ar"])).toEqual(Language.French);
    expect(pickLanguage(["AR-ma"])).toEqual(Language.Arabic);
    expect(pickLanguage(["ary-MA", "fr"])).toEqual("ary");
    expect(pickLanguage(["de"])).toEqual(Language.English);
    expect(pickLanguage([])).toEqual(Language.English);
  });

  it("should not mistake what every object has for a language", () => {
    expect(isLanguage("toString")).toBe(false);
    expect(isLanguage(null)).toBe(false);
    expect(isLanguage(["ar"])).toBe(false);
    expect(isLanguage("ar")).toBe(true);
  });

  it("should write both kinds of Arabic from right to left, and name things alike in them", () => {
    expect(languages.map(getDirection)).toEqual(["rtl", "rtl", "ltr", "ltr", "ltr"]);
    expect(languages.map(toApiLanguage)).toEqual(["ar", "ar", "en", "es", "fr"]);
  });

  it("should format numbers, with one decimal at most", () => {
    expect(languages.map(lang => formatNumber(lang, 12_345.67).replace(/\s/g, " ")))
      .toEqual(["12.345,7", "12.345,7", "12,345.7", "12.345,7", "12 345,7"]);
  });

  it("should fill the placeholders", () => {
    expect(translate(Language.English, "timeLeft", { time: "1 hr" })).toEqual("in 1 hr");
    expect(translate(Language.French, "reminderBefore", { time: "10 minutes" })).toEqual("10 minutes avant");
    expect(translate(Language.English, "timeLeft")).toEqual("in {time}");
  });

  it("should format durations", () => {
    expect(formatDuration(Language.English, 5_000)).toEqual(`1${NBSP}hr 23${NBSP}min`);
    expect(formatDuration(Language.English, 3_600)).toEqual(`1${NBSP}hr`);
    expect(formatDuration(Language.English, 60)).toEqual(`1${NBSP}min`);
    expect(formatDuration(Language.English, 3_659)).toEqual(`1${NBSP}hr`);
    expect(formatDuration(Language.English, 59.9)).toMatch(/^59\u00A0sec/);
    expect(formatDuration(Language.English, -3)).toMatch(/^0\u00A0sec/);
  });

  it("should write quantities in full", () => {
    expect([2, 5].map(count => formatUnit(Language.English, count, "day"))).toEqual(["2 days", "5 days"]);
    expect([2, 5, 15].map(count => formatUnit(Language.Arabic, count, "day"))).toEqual(["يومين", "5 أيام", "15 يومًا"]);
    expect([5, 30].map(count => formatUnit(Language.Arabic, count, "minute"))).toEqual(["5 دقائق", "30 دقيقة"]);
    expect([2, 3, 10].map(count => formatUnit(Language.Arabic, count, "second"))).toEqual(["ثانيتين", "3 ثوان", "10 ثوان"]);
  });

  it("should write Arabic with Western digits", () => {
    expect(formatDuration(Language.Arabic, 5_000)).toEqual(`ساعة و23${NBSP}دقيقة`);
    expect(formatDuration(Language.Arabic, 7_320)).toEqual("ساعتين ودقيقتين");
  });

  it("should write Darija with its own units", () => {
    expect(formatDuration("ary", 5_000)).toEqual(`ساعة و23${NBSP}دقيقة`);
    expect(formatDuration("ary", 4 * 3_600 + 5 * 60)).toEqual(["4", "د", "السوايع و5", "د", "الدقايق"].join(NBSP));
    expect([1, 2, 5, 47].map(count => formatUnit("ary", count, "day"))).toEqual(["نهار", "يوماين", "5 أيام", "47 يوم"]);
    expect([3, 10, 11].map(count => formatUnit("ary", count, "day"))).toEqual(["3 أيام", "10 أيام", "11 يوم"]);
    expect(formatDuration("ary", 0)).toEqual(`0${NBSP}ثانية`);
  });
});

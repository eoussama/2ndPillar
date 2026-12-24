import type { TPageLanguage } from "./i18n";
import { Language, toGregorianMonth } from "@2ndpillar/core";
import { flush } from "solid-js";
import { setPreferences } from "./preferences";
import { FakeApi } from "./testing";
import { comma, dateOf, duration, inSentence, lang, nameOf, number, quantity, t } from "./text";



describe("text", () => {
  const { date } = new FakeApi().getTimes(20_810);
  const december = toGregorianMonth(12).name;

  const speak = (language: TPageLanguage) => {
    setPreferences({ lang: language });
    flush();
  };

  it("should follow the language of the page", () => {
    const say = () => [lang(), t("retry"), nameOf(december), inSentence(december), dateOf(date.gregorian), number(1_234.5), comma()].map(text => text.replace(/\s/g, " "));

    expect(say()).toEqual(["en", "Try again", "December", "December", "23 December 2026", "1,234.5", ", "]);

    speak(Language.French);
    expect(say()).toEqual(["fr", "Réessayer", "Décembre", "décembre", "23 décembre 2026", "1 234,5", ", "]);

    speak("ary");
    expect(say()).toEqual(["ary", expect.any(String), "دجنبر", "دجنبر", "23 دجنبر 2026", "1.234,5", "، "]);
  });

  it("should format durations and quantities", () => {
    expect(duration(7_260).replace(/\s/g, " ")).toEqual("2 hr 1 min");
    expect(quantity(2, "day")).toEqual("2 days");
    expect(t("timeLeft", { time: "2 hr" })).toEqual("in 2 hr");
  });

  it("should name something in another language when asked to", () => {
    expect(nameOf(december, Language.Spanish)).toEqual("Diciembre");
    expect(nameOf(december, "ary")).toEqual("دجنبر");
  });
});

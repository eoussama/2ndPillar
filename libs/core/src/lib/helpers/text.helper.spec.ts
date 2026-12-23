import { normalizeText } from "./text.helper";



describe("normalizeText", () => {
  it("should ignore case, accents and punctuation", () => {
    expect(normalizeText("  Kénitra ")).toEqual("kenitra");
    expect(normalizeText("M'diq")).toEqual("mdiq");
    expect(normalizeText("Tan-Tan")).toEqual(normalizeText("tan  tan"));
  });

  it("should ignore the variants of the Arabic letters", () => {
    expect(normalizeText("أكادير")).toEqual("اكادير");
    expect(normalizeText("آسفي")).toEqual("اسفي");
    expect(normalizeText("القنيطرة")).toEqual("القنيطره");
    expect(normalizeText("سيدي يحيى")).toEqual("سيدي يحيي");
    expect(normalizeText("ٱلصَّلَوٰةَ")).toEqual("الصلوه");
  });
});

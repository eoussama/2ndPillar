import { isTheme, THEME_NAMES, THEMES } from "./theme";



describe("theme", () => {
  it("should be one there is", () => {
    expect(THEMES.every(isTheme)).toBe(true);
    expect(["", "blue", "constructor", null, undefined, 1].some(isTheme)).toBe(false);
  });

  it("should have a name", () => {
    expect(Object.keys(THEME_NAMES)).toEqual(THEMES);
  });
});

/**
 * @description
 * The themes to choose from, the first one following the browser.
 */
export const THEMES = ["auto", "light", "dark"] as const;

/**
 * @description
 * A theme.
 */
export type TTheme = typeof THEMES[number];

/**
 * @description
 * What the themes are called.
 */
export const THEME_NAMES = { auto: "themeAuto", light: "themeLight", dark: "themeDark" } as const;

/**
 * @description
 * Whether something is a theme.
 *
 * @param value What it is.
 * @returns Whether it is one.
 */
export const isTheme = (value: unknown): value is TTheme => THEMES.includes(value as TTheme);

// Draws the images of the website that are not part of the page, from the logo: the icons it is
// installed with, and the card that goes with a link to it. `pnpm images` draws them again.
/// <reference lib="dom" />

import type { Page } from "@playwright/test";
import { Buffer } from "node:buffer";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { CARD } from "./plugins/pages.mts";
import { STRINGS } from "./src/i18n/strings.ts";



const { resolve } = createRequire(import.meta.url);
const folder = join(import.meta.dirname, "public");

const embed = (path: string, type: string) => `data:${type};base64,${readFileSync(path).toString("base64")}`;

const LOGO = embed(join(import.meta.dirname, "../../assets/logo.svg"), "image/svg+xml");
const LATIN = embed(resolve("@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2"), "font/woff2");
const ARABIC = embed(resolve("@fontsource/amiri/files/amiri-arabic-400-normal.woff2"), "font/woff2");

/**
 * @description
 * The icons: their size, how much of it the logo takes, and what is behind it. Devices cut the
 * last one the way they like.
 */
const ICONS = [
  { name: "icon-192.png", type: "image/png", size: 192, share: 1, background: "transparent" },
  { name: "icon-512.webp", type: "image/webp", size: 512, share: 1, background: "transparent" },
  { name: "icon-maskable.webp", type: "image/webp", size: 512, share: 0.8, background: "#faf8f2" },
];

const STAR = "M0 -11.3L3.3 -8H8V-3.3L11.3 0L8 3.3V8H3.3L0 11.3L-3.3 8H-8V3.3L-11.3 0L-8 -3.3V-8H-3.3Z";

/**
 * @description
 * Where the prayers are on the path of the sun, from one side of the horizon to the other.
 */
const PRAYERS = [-9, 48, 90, 137, 180, 189].map((degrees) => {
  const angle = degrees * Math.PI / 180;

  return [600 - 520 * Math.cos(angle), 520 - 430 * Math.sin(angle)];
});

/**
 * @description
 * Draws the icons.
 *
 * @param page The page to draw them in.
 * @returns A promise that resolves once they are saved.
 */
async function drawIcons(page: Page): Promise<void> {
  for (const { name, type, size, share, background } of ICONS) {
    const drawn = await page.evaluate(async ({ logo, type, size, share, background }) => {
      const image = new Image();
      const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
      const context = canvas.getContext("2d")!;
      const start = size * (1 - share) / 2;

      image.src = logo;
      await image.decode();
      context.imageSmoothingQuality = "high";
      context.fillStyle = background;
      context.fillRect(0, 0, size, size);
      context.drawImage(image, start, start, size * share, size * share);

      return canvas.toDataURL(type, 0.86).split(",")[1];
    }, { logo: LOGO, type, size, share, background });

    writeFileSync(join(folder, name), Buffer.from(drawn, "base64"));
  }
}

/**
 * @description
 * Draws a card in each language.
 *
 * @param page The page to draw them in.
 * @returns A promise that resolves once they are saved.
 */
async function drawCards(page: Page): Promise<void> {
  for (const lang of ["ar", "en", "es", "fr"] as const) {
    const [title, name] = STRINGS[lang].pageTitle.split(" · ");

    await page.setContent(`<!doctype html>
      <html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}">
        <style>
          @font-face { font-family: Newsreader; src: url("${LATIN}"); font-weight: 200 800; }
          @font-face { font-family: Amiri; src: url("${ARABIC}"); }
          body { display: grid; align-content: center; justify-items: center; height: 100vh; margin: 0; padding-top: 60px; box-sizing: border-box; background: #0b6b41; color: #fbf8ef; font-family: Newsreader, Amiri; text-align: center; }
          svg { position: absolute; inset: 0; z-index: -1; }
          img { width: 170px; border: 5px solid #fbf8ef; border-radius: 50%; }
          h1 { max-width: 860px; margin: 22px 0 0; font-size: ${lang === "ar" ? 92 : 78}px; font-weight: 500; letter-spacing: ${lang === "ar" ? 0 : -0.02}em; line-height: 1.08; text-wrap: balance; }
          p { margin: 20px 0 0; color: #f0cd82; font-size: ${lang === "ar" ? 48 : 38}px; line-height: 1.2; }
        </style>
        <svg viewBox="0 0 1200 630">
          <defs>
            <pattern id="zellige" width="100" height="100" patternUnits="userSpaceOnUse">
              <path d="M40 0L51.7 11.7H68.3V28.3L80 40L68.3 51.7V68.3H51.7L40 80L28.3 68.3H11.7V51.7L0 40L11.7 28.3V11.7H28.3Z" transform="scale(1.25)" fill="none" stroke="#fbf8ef" />
            </pattern>
            <radialGradient id="light"><stop stop-color="#fff" stop-opacity="0" offset=".45" /><stop stop-color="#fff" offset="1" /></radialGradient>
            <radialGradient id="glow"><stop stop-color="#ecb94f" stop-opacity=".55" /><stop stop-color="#ecb94f" stop-opacity="0" offset="1" /></radialGradient>
            <mask id="edges"><rect width="1200" height="630" fill="url(#light)" /></mask>
          </defs>
          <rect width="1200" height="630" fill="url(#zellige)" mask="url(#edges)" opacity=".28" />
          <path d="M0 520H1200" stroke="#fbf8ef" opacity=".3" />
          <path d="M80 520A520 430 0 0 1 1120 520" fill="none" stroke="#ecb94f" stroke-width="3" />
          <path d="M80 520A520 430 0 0 0 134 712M1120 520A520 430 0 0 1 1066 712" fill="none" stroke="#fbf8ef" stroke-width="2" stroke-dasharray="3 9" opacity=".6" />
          <circle cx="600" cy="90" r="110" fill="url(#glow)" />
          ${PRAYERS.map(([x, y], index) => `<path d="${STAR}" transform="translate(${x} ${y}) scale(${index === 2 ? 2.6 : 1.3})" fill="${index === 2 ? "#ecb94f" : "#fbf8ef"}" />`).join("")}
        </svg>
        <img src="${LOGO}" alt="" />
        <h1>${title}</h1>
        <p>${name}</p>
      </html>`);

    await page.evaluate(async () => document.fonts.ready.then(() => undefined));
    await page.screenshot({ path: join(folder, CARD.getPath(lang)), type: "jpeg", quality: 88 });
  }
}

/**
 * @description
 * Draws all of them.
 *
 * @returns A promise that resolves once they are saved.
 */
async function draw(): Promise<void> {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: CARD.width, height: CARD.height } });

  mkdirSync(join(folder, "cards"), { recursive: true });

  try {
    await drawIcons(page);
    await drawCards(page);
  }
  finally {
    await browser.close();
  }
}

void draw();

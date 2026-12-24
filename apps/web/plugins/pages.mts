import type { Plugin } from "vite";
import { globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { CITIES } from "../../../libs/adhan/src/lib/consts/cities.const.ts";
import { STRINGS } from "../src/i18n/strings.ts";
import { getCityPath } from "../src/slug.ts";



/**
 * @description
 * The languages the pages are in, along with what only these pages say. Darija is left out:
 * search engines do not tell it from Arabic, and neither do the names of the cities.
 */
const TEXTS = {
  ar: {
    language: "العربية",
    city: "مواقيت الصلاة الرسمية في {city} لليوم وللشهر كله: الفجر والظهر والعصر والمغرب والعشاء، حسب وزارة الأوقاف والشؤون الإسلامية. مجانًا وبلا إعلانات.",
    cities: "مواقيت الصلاة في مدن المغرب",
    list: "مواقيت الصلاة الرسمية لوزارة الأوقاف والشؤون الإسلامية، مدينة بمدينة. مجانًا وبلا إعلانات.",
    script: "تحتاج هذه الصفحة إلى جافاسكريبت لعرض المواقيت.",
  },
  en: {
    language: "English",
    city: "Official prayer times in {city} for today and the whole month: Fajr, Dhuhr, Asr, Maghrib and Isha, from the Ministry of Habous. Free, with no ads.",
    cities: "Prayer times in the cities of Morocco",
    list: "The official prayer times of the Ministry of Habous, city by city. Free, with no ads.",
    script: "This page needs JavaScript to show the prayer times.",
  },
  es: {
    language: "Español",
    city: "Horarios oficiales de oración en {city} para hoy y todo el mes: Fajr, Dhuhr, Asr, Maghrib e Isha, según el Ministerio de Habus. Gratis y sin anuncios.",
    cities: "Horarios de oración en las ciudades de Marruecos",
    list: "Los horarios oficiales de oración del Ministerio de Habus, ciudad por ciudad. Gratis y sin anuncios.",
    script: "Esta página necesita JavaScript para mostrar los horarios.",
  },
  fr: {
    language: "Français",
    city: "Horaires officiels des prières à {city} pour aujourd’hui et tout le mois : Fajr, Dohr, Asr, Maghrib et Icha, selon le ministère des Habous. Gratuit et sans publicité.",
    cities: "Horaires de prière dans les villes du Maroc",
    list: "Les horaires officiels des prières du ministère des Habous, ville par ville. Gratuit et sans publicité.",
    script: "Cette page a besoin de JavaScript pour afficher les horaires.",
  },
} as const;

type TPageLang = keyof typeof TEXTS;

export const LANGUAGES = Object.keys(TEXTS) as TPageLang[];

/**
 * @description
 * The image that goes with a link to the website, in the language of the page it is about.
 */
export const CARD = { width: 1200, height: 630, getPath: (lang: TPageLang) => `cards/${lang}.jpg` };

/**
 * @description
 * What a page is about, for search engines and for whoever is sent a link to it.
 */
type TAbout = {
  title: string;
  description: string;
  lang: TPageLang;

  /**
   * @description
   * Where it is, from the root of the website.
   */
  path: string;

  /**
   * @description
   * Where it is in each language, when there are several of them.
   */
  versions?: Partial<Record<TPageLang, string>>;
};

/**
 * @description
 * The page the website opens on.
 */
const HOME: TAbout = {
  title: STRINGS.en.pageTitle,
  description: "Official prayer times of every city of Morocco, calendars to subscribe to on iPhone and Android, the Hijri calendar and the Qibla. Free, with no ads and no tracking.",
  lang: "en",
  path: "",
};

const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll("\"", "&quot;");

/**
 * @description
 * Writes what tells what a page is about.
 *
 * @param about What it is about.
 * @param site The address of the website.
 * @returns The tags.
 */
function describePage(about: TAbout, site: string): string {
  const { title, description, lang, path, versions = {} } = about;
  const url = `${site}${path}`;

  return [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    ...Object.entries(versions).map(([lang, path]) => `<link rel="alternate" hreflang="${lang}" href="${site}${path}" />`),
    ...versions.en ? [`<link rel="alternate" hreflang="x-default" href="${site}${versions.en}" />`] : [],
    "<meta property=\"og:type\" content=\"website\" />",
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:site_name" content="${escape(STRINGS[lang].name)}" />`,

    // Whoever shows it is not on the website, and may not wait for it to know its size.
    `<meta property="og:image" content="${site}${CARD.getPath(lang)}" />`,
    `<meta property="og:image:width" content="${CARD.width}" />`,
    `<meta property="og:image:height" content="${CARD.height}" />`,
    `<meta property="og:image:alt" content="${escape(STRINGS[lang].pageTitle)}" />`,
    "<meta name=\"twitter:card\" content=\"summary_large_image\" />",
  ].join("\n    ");
}

/**
 * @description
 * Writes the pages of the website besides the first one: the times of each city, which are the
 * same application opened on that city, and the list of the cities, all of them in each language.
 *
 * @param home The first page, as it is built.
 * @param site The address of the website.
 * @param logo Where the logo is, from the root of the website.
 * @returns The pages, by their path from the root of the website.
 */
export function writePages(home: string, site: string, logo: string): Map<string, string> {
  const pages = new Map<string, string>();

  const add = (about: TAbout, city: string | undefined, content: string) => {
    const { lang } = about;
    const root = "../".repeat(about.path.split("/").length - 1);
    const attributes = [`lang="${lang}"`, `dir="${lang === "ar" ? "rtl" : "ltr"}"`, `data-root="${root}"`, ...city ? [`data-city="${city}"`] : []];

    pages.set(about.path, home
      .replace(/<html[^>]*>/, `<html ${attributes.join(" ")}>`)
      .replace(describePage(HOME, site), () => describePage(about, site))
      .replace(/<div id="app">.*<\/div>/s, () => `<div id="app">\n${content}\n    </div>`)
      .replaceAll(/(href|src)="\.\//g, `$1="${root}`));
  };

  const versionsOf = (getPath: (lang: TPageLang) => string) => Object.fromEntries(LANGUAGES.map(lang => [lang, getPath(lang)]));

  for (const lang of LANGUAGES) {
    const texts = TEXTS[lang];
    const { name, titleIn } = STRINGS[lang];

    for (const [id, city] of Object.entries(CITIES)) {
      const title = titleIn.replace("{city}", city[lang]);
      const description = texts.city.replace("{city}", city[lang]);
      const versions = versionsOf(lang => getCityPath(lang, city)!);

      add({ title: `${title} · ${name}`, description, lang, path: versions[lang], versions }, id, `      <noscript>
        <h1>${escape(title)}</h1>
        <p>${escape(texts.script)}</p>
      </noscript>`);
    }

    const collator = new Intl.Collator(lang);
    const cities = Object.values(CITIES).sort((a, b) => collator.compare(a[lang], b[lang]));

    add({ title: `${texts.cities} · ${name}`, description: texts.list, lang, path: `${lang}/`, versions: versionsOf(lang => `${lang}/`) }, undefined, `      <header>
        <a class="brand" href="./">
          <img src="./${logo}" width="44" height="44" alt="" />
          <span>${escape(name)}</span>
        </a>
        <nav class="settings">
          ${LANGUAGES.filter(other => other !== lang).map(other => `<a href="./${other}/" lang="${other}" hreflang="${other}">${TEXTS[other].language}</a>`).join("\n          ")}
        </nav>
      </header>
      <main class="cities">
        <h1>${escape(texts.cities)}</h1>
        <p class="lead">${escape(texts.list)}</p>
        <ul>
          ${cities.map(city => `<li><a href="./${getCityPath(lang, city)}">${escape(city[lang])}</a></li>`).join("\n          ")}
        </ul>
      </main>`);

    // It is only made of links: there is nothing to run, nor to ask the API for.
    pages.set(`${lang}/`, pages.get(`${lang}/`)!.replaceAll(/\n *<(?:script type="module"|link rel="(?:modulepreload|preconnect)")[^>]*>(?:<\/script>)?/g, ""));
  }

  return pages;
}

/**
 * @description
 * Writes the pages of the cities along with the website, and lists them for search engines.
 *
 * @param folder Where the website is built.
 * @param site The address it is going to be on.
 * @returns The plugin.
 */
export function pages(folder: string, site: string): Plugin {
  const root = `${site.replace(/\/+$/, "")}/`;

  return {
    name: "2ndpillar:pages",
    enforce: "post",
    transformIndexHtml: html => html.replace("<!-- about -->", () => describePage(HOME, root)),
    writeBundle() {
      const [logo] = globSync("assets/logo-*.webp", { cwd: folder });
      const written = writePages(readFileSync(join(folder, "index.html"), "utf8"), root, logo.replaceAll("\\", "/"));

      for (const [path, page] of written) {
        const file = join(folder, path, "index.html");

        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, page);
      }

      const urls = ["", ...written.keys()].map(path => `  <url><loc>${root}${path}</loc></url>`);

      writeFileSync(join(folder, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
      writeFileSync(join(folder, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${root}sitemap.xml\n`);
    },
  };
}

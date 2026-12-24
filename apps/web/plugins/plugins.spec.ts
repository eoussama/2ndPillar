import type { Plugin } from "vite";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { offline } from "./offline.mts";
import { pages, writePages } from "./pages.mts";
import { policy } from "./policy.mts";



const TEMPLATE = readFileSync(join(import.meta.dirname, "../index.html"), "utf8");

const transform = (plugin: Plugin, html = TEMPLATE) => (plugin.transformIndexHtml as (html: string) => string)(html);
const write = (plugin: Plugin) => (plugin.writeBundle as () => void)();

describe("the policy", () => {
  const read = (html: string) => /Content-Security-Policy" content="([^"]*)"/.exec(html)?.[1].split("; ");

  it("should only allow the website and the API", () => {
    expect(read(transform(policy("https://api.example.com/v2", true)))).toEqual(expect.arrayContaining(["default-src 'none'", "script-src 'self'", "connect-src https://api.example.com"]));
  });

  it("should reach the API while the rest is loading", () => {
    expect(transform(policy("https://api.example.com/v2", true))).toContain(`<link rel="preconnect" href="https://api.example.com" crossorigin />`);
  });

  it.each(["", "/"])("should allow the website alone when the API is %j", (api) => {
    const html = transform(policy(api, true));

    expect(read(html)).toContain("connect-src 'self'");
    expect(html).not.toContain("preconnect");
  });

  it("should not get in the way of the development server", () => {
    expect(transform(policy("https://api.example.com", false))).not.toMatch(/policy|preconnect/i);
  });
});

describe("the build", () => {
  const SITE = "https://example.com/pillar";

  let folder: string;

  const save = (path: string, content: string) => {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), content);
  };

  const load = (path: string) => readFileSync(join(folder, path), "utf8");
  const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");
  const list = (page: Document, selector: string, attribute: string) => [...page.querySelectorAll(selector)].map(element => element.getAttribute(attribute));

  // The pages are written once, there are hundreds of them.
  const home = transform(pages("", SITE), transform(policy("https://api.example.com", true))).replace("./src/main.tsx", "./assets/index-1.js");
  const written = writePages(home, `${SITE}/`, "assets/logo-1.webp");
  const open = (path: string) => parse(written.get(path)!);

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "2ndpillar-"));
    save("index.html", home);
    save("assets/index-1.js", "run()");
    save("assets/logo-1.webp", "logo");
    save("theme.js", "theme()");
    save("worker.js", "work();");
  });

  afterEach(() => rmSync(folder, { recursive: true }));

  it("should tell what the first page is about", () => {
    const page = parse(home);

    expect(page.title).toEqual("Prayer times in Morocco · The Second Pillar");
    expect(list(page, "link[rel=canonical]", "href")).toEqual([`${SITE}/`]);
    expect(list(page, "link[rel=alternate]", "href")).toEqual([]);
    expect(list(page, "[property='og:image']", "content")).toEqual([`${SITE}/cards/en.jpg`]);
  });

  it("should go with an image in the language of the page", () => {
    const page = open("ar/tangier/");
    const read = (property: string) => list(page, `[property='${property}']`, "content")[0];

    expect(read("og:image")).toEqual(`${SITE}/cards/ar.jpg`);
    expect(read("og:image:alt")).toEqual("مواقيت الصلاة بالمغرب · الركن الثاني");
    expect(read("og:site_name")).toEqual("الركن الثاني");
    expect(list(open("fr/"), "[property='og:image']", "content")).toEqual([`${SITE}/cards/fr.jpg`]);
  });

  it("should write a page for each city", () => {
    const page = open("fr/tanger/");
    const { dir, lang, dataset } = page.documentElement;

    expect({ dir, lang, ...dataset }).toEqual({ dir: "ltr", lang: "fr", root: "../../", city: "14" });
    expect(page.title).toEqual("Horaires de prière à Tanger · The Second Pillar");
    expect(list(page, "meta[name=description]", "content")[0]).toContain("à Tanger");
    expect(list(page, "[property='og:title']", "content")).toEqual([page.title]);
    expect(list(page, "[property='og:url'], [rel=canonical]", "content")[1]).toEqual(`${SITE}/fr/tanger/`);
    expect(list(page, "script", "src")).toEqual(["../../theme.js", "../../assets/index-1.js"]);
    expect(list(page, "[rel=preconnect]", "href")).toEqual(["https://api.example.com"]);
    expect(page.querySelector("#app")?.textContent).not.toContain("API");

    expect(Object.fromEntries([...page.querySelectorAll("link[rel=alternate]")].map(link => [link.getAttribute("hreflang"), link.getAttribute("href")]))).toEqual({
      "ar": `${SITE}/ar/tangier/`,
      "en": `${SITE}/en/tangier/`,
      "es": `${SITE}/es/tanger/`,
      "fr": `${SITE}/fr/tanger/`,
      "x-default": `${SITE}/en/tangier/`,
    });

    expect(open("ar/tangier/").documentElement.dir).toEqual("rtl");
    expect(open("ar/tangier/").title).toEqual("مواقيت الصلاة في طنجة · الركن الثاني");
  });

  it("should list the cities in each language, without anything to run", () => {
    const page = open("es/");
    const links = list(page, ".cities a", "href");

    expect(list(page, "script", "src")).toEqual(["../theme.js"]);
    expect(list(page, "[rel=preconnect]", "href")).toEqual([]);
    expect(list(page, "nav a", "href")).toEqual(["../ar/", "../en/", "../fr/"]);
    expect(list(page, ".brand, .brand img", "src")).toEqual([null, "../assets/logo-1.webp"]);
    expect(links).toHaveLength(190);
    expect(links).toContain("../es/tanger/");
    expect(links.filter(link => !written.has(link!.replace("../", "")))).toEqual([]);

    const names = [...page.querySelectorAll(".cities a")].map(({ textContent }) => textContent);

    expect(names).toEqual([...names].sort(new Intl.Collator("es").compare));
  });

  it("should write them along with the website, and list them for search engines", { timeout: 60_000 }, () => {
    write(pages(folder, `${SITE}/`));
    expect(load("ar/tangier/index.html")).toEqual(written.get("ar/tangier/"));

    const addresses = [...load("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(([, address]) => address);

    expect(addresses).toHaveLength(1 + 4 * 191);
    expect(addresses.filter(address => !existsSync(join(folder, address.replace(SITE, ""), "index.html")))).toEqual([]);
    expect(load("robots.txt")).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });

  it("should tell the worker which files to keep", () => {
    const build = () => {
      save("worker.js", "work();");
      write(offline(folder));

      return JSON.parse(/^Object\.assign\(self, (\{.*\})\);\nwork\(\);$/.exec(load("worker.js"))![1]) as { files: string[]; version: string };
    };

    const { files, version } = build();

    expect(files).toEqual(["assets/index-1.js", "assets/logo-1.webp", "./", "theme.js"]);
    expect(version).toMatch(/^[\da-f]{12}$/);
    expect(build().version).toEqual(version);

    // One that goes by the same name after a change.
    save("theme.js", "theme(1)");
    expect(build().version).not.toEqual(version);
  });
});

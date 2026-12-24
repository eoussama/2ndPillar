import { Language } from "@2ndpillar/core";
import { CITIES, visit } from "./testing";



describe("link", () => {
  const SITE = "https://2ndpillar.example.com/";

  const load = async (isBuilt = true) => {
    vi.stubEnv("PROD", isBuilt);
    vi.resetModules();

    return import("./link");
  };

  it.each([
    ["/", {}],
    ["/?city=58&lang=fr", { city: 58, lang: "fr" }],
    ["/?lang=ary", { lang: "ary" }],
    ["/?city=1#month", { city: 1 }],
    // One that goes by another identifier now.
    ["/?city=303", { city: 94 }],
    ["/?city=&lang=", {}],
    ["/?city=0&lang=de", {}],
    ["/?city=-1&lang=EN", {}],
    ["/?city=1.5", {}],
    ["/?city=1e3", {}],
    ["/?city=Rabat", {}],
    ["/?city=1234567", {}],
    ["/?lang=constructor", {}],
    ["/?theme=dark", { theme: "dark" }],
    ["/?theme=blue", {}],
  ])("should read %s", async (address, link) => {
    visit(address);

    expect((await load()).readLink()).toEqual(link);
  });

  it("should read the page of a city", async () => {
    visit("/fr/tanger/", { city: "14", lang: "fr" });
    expect((await load()).readLink()).toEqual({ city: 14, lang: "fr" });

    visit("/ar/tangier/?lang=ary", { city: "14", lang: "ar" });
    expect((await load()).readLink()).toEqual({ city: 14, lang: "ary" });

    // The first one is about none, whichever way it is written.
    visit("/index.html", { lang: "fr" });
    expect((await load()).readLink()).toEqual({});
  });

  it("should only leave what is left of it in the address", async () => {
    visit("/?city=58&lang=fr&utm=1#month");

    const { writeLink } = await load();

    writeLink({ city: 58, lang: Language.French });
    expect(location.href).toEqual(`${SITE}?city=58&lang=fr&utm=1#month`);

    writeLink({ lang: Language.French });
    expect(location.href).toEqual(`${SITE}?lang=fr&utm=1#month`);

    writeLink({});
    expect(location.href).toEqual(`${SITE}?utm=1#month`);
  });

  it("should leave the address alone when there is nothing to change", async () => {
    const { writeLink } = await load();
    const replace = vi.spyOn(history, "replaceState");

    writeLink({});
    expect(replace).not.toHaveBeenCalled();
  });

  it("should leave the page of a city once it is about something else", async () => {
    visit("/fr/tanger/?utm=1#month", { city: "14", lang: "fr" });

    const { readLink, writeLink } = await load();

    writeLink({ city: 14, lang: Language.French });
    expect(location.href).toEqual(`${SITE}fr/tanger/?utm=1#month`);

    writeLink({ lang: Language.French });
    expect(location.href).toEqual(`${SITE}?utm=1&lang=fr#month`);
    expect(readLink()).toEqual({ lang: "fr" });

    writeLink({});
    expect(location.href).toEqual(`${SITE}?utm=1#month`);
  });

  it("should link to the page of a city", async () => {
    const [, tangier, , unknown] = CITIES;
    const { toLink } = await load();

    expect(toLink(tangier, Language.Spanish)).toEqual(`${SITE}es/tanger/`);
    expect(toLink(tangier, Language.Arabic)).toEqual(`${SITE}ar/tangier/`);
    expect(toLink(tangier, "ary")).toEqual(`${SITE}ar/tangier/?lang=ary`);

    // The build knew nothing about it.
    expect(toLink(unknown, Language.French)).toEqual(`${SITE}?city=9999&lang=fr`);
  });

  it("should tell the theme apart from the page of a city", async () => {
    visit("/fr/tanger/?theme=dark", { city: "14", lang: "fr" });

    const { readLink, writeLink } = await load();

    expect(readLink()).toEqual({ city: 14, lang: "fr", theme: "dark" });
    writeLink({ city: 14, lang: Language.French });
    expect(location.href).toEqual(`${SITE}fr/tanger/`);

    writeLink({ city: 14, theme: "light" });
    expect(location.href).toEqual(`${SITE}?city=14&theme=light`);
  });

  it("should link to another view of the website, from its root", async () => {
    visit("/fr/tanger/", { city: "14", lang: "fr" });

    const { toView } = await load();

    expect(toView("screen", { city: 58, lang: "ary" })).toEqual(`${SITE}?view=screen&city=58&lang=ary`);
    expect(toView("widget", { city: 58, theme: "dark" })).toEqual(`${SITE}?view=widget&city=58&theme=dark`);
  });

  it("should link to the first page while the others are not built", async () => {
    const { toLink } = await load(false);

    expect(toLink(CITIES[1], "ary")).toEqual(`${SITE}?city=14&lang=ary`);
  });
});

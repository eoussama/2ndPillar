import { cleanLink, readLink, toLink } from "./link";



describe("link", () => {
  const visit = (address: string) => history.replaceState(null, "", address);

  afterEach(() => visit("/"));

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
  ])("should read %s", (address, link) => {
    visit(address);

    expect(readLink()).toEqual(link);
  });

  it("should only remove what it is told to from the address", () => {
    visit("/?city=58&lang=fr&utm=1#month");
    cleanLink(["city", "theme"]);
    expect(location.href).toEqual("https://2ndpillar.example.com/?lang=fr&utm=1#month");

    cleanLink(["lang", "utm"]);
    expect(location.href).toEqual("https://2ndpillar.example.com/#month");
  });

  it("should leave the address alone when there is nothing to remove", () => {
    const replace = vi.spyOn(history, "replaceState");

    cleanLink(["city", "lang"]);
    expect(replace).not.toHaveBeenCalled();
  });

  it("should link to a city in a language", () => {
    expect(toLink({ city: 58, lang: "ary" })).toEqual("https://2ndpillar.example.com/?city=58&lang=ary");
  });
});

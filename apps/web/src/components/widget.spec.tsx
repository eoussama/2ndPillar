import { at, FakeApi, find, goTo, read, visit } from "../testing";



describe("widget", () => {
  let api: FakeApi;

  beforeEach(() => {
    vi.resetModules();
    api = new FakeApi().install();
  });

  const open = async (time: number, address = "/?view=widget&city=14&lang=en") => {
    visit(address);
    vi.setSystemTime(time);

    // What the address asks for is only read once.
    const [{ Widget }, { mount }] = await Promise.all([import("./widget"), import("../testing")]);

    await mount(() => <Widget />);
  };

  const marked = (name: string) => read(`.block .${name}`);

  it("should show the prayers of the day and the next one", async () => {
    await open(at(13, 0));

    expect(document.title).toEqual("Prayer times in Tangier · The Second Pillar");
    expect(read(".block .place")).toEqual(["Tangier"]);
    expect(read(".block .note")).toEqual(["13 Rajab 1448"]);
    expect(read(".block .coming")).toEqual(["Asr in 2 hr 10 min"]);
    expect(read(".block li").length).toEqual(6);
    expect(marked("next")).toEqual(["Asr 15:10"]);
    expect(marked("passed")).toEqual(["Fajr 05:50", "Sunrise 07:20", "Dhuhr 12:30"]);

    // Its time has come.
    await goTo(at(15, 10));
    expect(marked("passed")).toContain("Asr 15:10");
    expect(marked("next")).toEqual(["Maghrib 17:30"]);
  });

  it("should go on with the following day", async () => {
    await open(at(23, 0));
    expect(read(".block .coming")).toEqual([expect.stringMatching(/^Fajr in 6 hr/)]);
    expect(marked("next")).toEqual([]);
    expect(marked("passed").length).toEqual(6);

    await goTo(at(0, 1, 1));
    expect(read(".block .note")).toEqual(["14 Rajab 1448"]);
    expect(marked("next")).toEqual([expect.stringMatching(/^Fajr/)]);
    expect(marked("passed")).toEqual([]);
  });

  it("should do without the next prayer when it is not known", async () => {
    api.on("timings/next", () => null);
    await open(at(23, 0));

    expect(read(".block .coming")).toEqual([]);
    expect(read(".block li").length).toEqual(6);
  });

  it("should say so when the times cannot be loaded", async () => {
    ["timings", "timings/next"].forEach(path => api.refuse(path));
    await open(at(13, 0));

    expect(read(".widget h1")).toEqual(["Prayer times in Morocco · The Second Pillar"]);
    expect(find(".widget .failure")).toBeDefined();
  });

  it("should be the same for everyone, and not save anything", async () => {
    const chosen = JSON.stringify({ city: 1, lang: "es", theme: "dark" });

    localStorage.setItem("2ndpillar:preferences", chosen);
    await open(at(13, 0), "/?view=widget&city=58&lang=fr&theme=light");

    expect(document.documentElement.lang).toEqual("fr");
    expect(document.documentElement.dataset.theme).toEqual("light");
    expect({ ...localStorage }).toEqual({ "2ndpillar:preferences": chosen });
  });

  it("should lead to the website, for the same city and in the same language", async () => {
    await open(at(13, 0), "/?view=widget&city=1&lang=ary");

    const link = find<HTMLAnchorElement>(".block .credit a");

    expect(link.href).toEqual("https://2ndpillar.example.com/?city=1&lang=ary");
    expect([link.target, link.rel]).toEqual(["_blank", "noopener"]);
  });

  it("should be there for a city that does not exist", async () => {
    await open(at(13, 0), "/?view=widget&city=9998&lang=en");

    expect(read(".block .place")).toEqual(["Tangier"]);
  });
});

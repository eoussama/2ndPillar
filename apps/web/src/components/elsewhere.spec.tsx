import { setPreferences } from "../preferences";
import { at, CITIES, click, enter, FakeApi, find, mountAt, read, settle } from "../testing";
import { Elsewhere } from "./elsewhere";



describe("elsewhere", () => {
  let api: FakeApi;

  beforeEach(() => {
    api = new FakeApi().install();
  });

  const open = async () => mountAt(at(13, 0), today => <Elsewhere today={today} />);

  it("should link to the screen of a mosque, for the city and in the language of the page", async () => {
    const link = () => find<HTMLAnchorElement>("#screen-open").href;

    await open();
    expect(link()).toEqual("https://2ndpillar.example.com/?view=screen&city=14&lang=en");

    setPreferences({ city: 58, lang: "ary" });
    await settle();
    expect(link()).toEqual("https://2ndpillar.example.com/?view=screen&city=58&lang=ary");
  });

  describe("on another website", () => {
    const embed = () => {
      const holder = document.createElement("div");

      holder.innerHTML = read("#widget-code")[0];

      return holder.querySelector("iframe")!;
    };

    it("should give the code of what it shows", async () => {
      await open();
      expect(read("#widget-preview .place")).toEqual(["Tangier"]);
      expect(embed().src).toEqual("https://2ndpillar.example.com/?view=widget&city=14&lang=en&theme=auto");
      expect(embed().title).toEqual("Prayer times in Tangier");

      setPreferences({ city: 1, lang: "fr" as never });
      await settle();
      expect(read("#widget-preview .place")).toEqual(["Rabat"]);
      expect(embed().src).toEqual("https://2ndpillar.example.com/?view=widget&city=1&lang=fr&theme=auto");
      expect(embed().title).toEqual("Horaires de prière à Rabat");
    });

    it("should not let the name of a city be anything else", async () => {
      const name = "\"Tangier\" onload=\"alert(1)\" &quot;";

      api.on("timings", () => ({ city: { ...CITIES[1], names: { ar: name, en: name, es: name, fr: name } }, timezone: "GMT", ...api.getTimes(api.today) }));
      await open();

      expect(embed().title).toEqual(`Prayer times in ${name}`);
      expect(embed().hasAttribute("onload")).toBe(false);
    });

    it("should be in the theme that is picked, and leave the one of the page alone", async () => {
      await open();
      await enter("#widget-theme", "dark");

      expect(embed().src).toMatch(/&theme=dark$/);
      expect(find("#widget-preview").dataset.theme).toEqual("dark");
      expect(localStorage.getItem("2ndpillar:preferences")).toBeNull();
    });

    it("should copy the code", async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);

      vi.stubGlobal("navigator", { clipboard: { writeText } });
      await open();
      expect(read("#widget-copy span:first-of-type")).toEqual(["Copy the code"]);

      await click("#widget-copy");
      expect(writeText).toHaveBeenCalledWith(find("#widget-code").textContent);
    });

    it("should wait for the times", async () => {
      ["timings", "timings/next"].forEach(path => api.refuse(path));
      await open();

      expect(read("#widget-code")).toEqual([]);
      expect(find("#screen-open")).toBeDefined();
    });
  });
});

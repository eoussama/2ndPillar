import { preferences, setPreferences } from "../preferences";
import { at, click, FakeApi, find, give, goTo, mount, read, settle, visit } from "../testing";
import { Screen } from "./screen";



describe("screen", () => {
  let api: FakeApi;

  beforeEach(() => {
    api = new FakeApi().install();
  });

  const open = async (time: number) => {
    vi.setSystemTime(time);
    await mount(() => <Screen />);
  };

  const marked = (name: string) => read(`.prayers .${name}`);

  it("should show the time, the date, the prayers and the next one", async () => {
    await open(at(13, 0));

    expect(document.title).toEqual("Prayer times in Tangier · The Second Pillar");
    expect(read(".screen h1")).toEqual(["Prayer times in Tangier"]);
    expect(read(".top .date span")).toEqual(["Wednesday 23 December 2026", "13 Rajab 1448"]);
    expect(read(".clock")).toEqual(["13:00:00"]);
    expect(read(".headline")).toEqual(["Asr in 2 hr 10 min"]);
    expect(find(".headline").classList).not.toContain("called");
    expect(read(".prayers li").length).toEqual(6);
    expect(marked("next")).toEqual([expect.stringMatching(/^Asr/)]);
    expect(marked("passed").map(text => text.split(" ")[0])).toEqual(["Fajr", "Sunrise", "Dhuhr"]);

    await settle(5_000);
    expect(read(".clock")).toEqual(["13:00:05"]);
  });

  it("should announce a prayer for a while once its time has come, but not the sunrise", async () => {
    await open(at(13, 0));

    const time = (index: number) => {
      const [hour, minute] = read(".prayers time")[index].split(":").map(Number);

      return at(hour, minute);
    };

    const asr = time(3);
    const sunrise = time(1);

    await goTo(asr - 1_000);
    expect(marked("called")).toEqual([]);

    await goTo(asr);
    expect(read(".headline")).toEqual(["It is time for Asr"]);
    expect(find(".headline").classList).toContain("called");
    expect(marked("called")).toEqual([expect.stringMatching(/^Asr/)]);
    expect(marked("next")).toEqual([]);
    expect(marked("passed").length).toEqual(3);

    await goTo(asr + 9 * 60_000 + 59_000);
    expect(read(".headline")).toEqual(["It is time for Asr"]);

    await goTo(asr + 10 * 60_000);
    expect(read(".headline")).toEqual([expect.stringMatching(/^Maghrib in/)]);
    expect(marked("next")).toEqual([expect.stringMatching(/^Maghrib/)]);
    expect(marked("passed").length).toEqual(4);

    document.body.replaceChildren();
    await open(sunrise);
    expect(read(".headline")).toEqual([expect.stringMatching(/^Dhuhr in/)]);
  });

  it("should go on with the following day", async () => {
    await open(at(23, 0));
    expect(read(".headline")).toEqual([expect.stringMatching(/^Fajr in .+ Tomorrow \d\d:\d\d$/)]);
    expect(marked("next")).toEqual([]);

    await goTo(at(0, 1, 1));
    expect(read(".top .date span")[0]).toEqual("Thursday 24 December 2026");
    expect(read(".clock")).toEqual(["00:01:00"]);
    expect(marked("next")).toEqual([expect.stringMatching(/^Fajr/)]);
    expect(marked("passed")).toEqual([]);
  });

  it("should do without the next prayer when it is not known", async () => {
    api.on("timings/next", () => null);
    await open(at(23, 0));

    expect(read(".headline")).toEqual([""]);
    expect(read(".prayers li").length).toEqual(6);
  });

  it("should go on without a connection, and tell so", async () => {
    await open(at(13, 0));
    expect(document.querySelector("#kept")).toBeNull();

    ["timings", "timings/next"].forEach(path => api.refuse(path));
    await goTo(at(9, 0, 1));
    expect(read("#kept")).toEqual(["No connection: these times were saved on this device."]);
    expect(read(".top .date span")[0]).toEqual("Thursday 24 December 2026");
  });

  it("should be in the language of its address, for its city", async () => {
    visit("/?view=screen&city=1&lang=fr");
    setPreferences({ city: 1, lang: "fr" as never });
    await open(at(13, 0));

    expect(read(".screen h1")).toEqual(["Horaires de prière à Rabat"]);
    expect(document.documentElement.lang).toEqual("fr");
    expect(preferences().city).toEqual(1);
  });

  it("should wait for the times of its city when a month is published late", async () => {
    visit("/?view=screen&city=58");
    vi.resetModules();

    const { Screen } = await import("./screen");
    const { mount } = await import("../testing");
    const publish = ["timings", "timings/next"].map(path => api.refuse(path, 404));
    const root = await mount(() => <Screen />);

    expect(read("[role=alert]", root)).toHaveLength(1);
    expect(api.requests).toContain("timings/cities");
    expect(location.search).toEqual("?view=screen&city=58");

    // Nobody knows which cities there are.
    const list = api.refuse("timings/cities");

    await settle(60_000);
    expect(location.search).toEqual("?view=screen&city=58");

    [list, ...publish].forEach(restore => restore());
    await settle(60_000);
    expect(read(".screen h1", root)).toEqual(["Prayer times in Casablanca"]);
    expect(location.search).toEqual("?view=screen&city=58");
  });

  it("should only leave the times once nobody is there", async () => {
    await open(at(13, 0));
    expect(find(".screen").classList).not.toContain("idle");
    expect(find<HTMLAnchorElement>(".controls a").href).toEqual("https://2ndpillar.example.com/");
    expect(document.querySelector("#full")).toBeNull();

    await settle(4_000);
    expect(find(".screen").classList).toContain("idle");
  });

  it("should keep the screen on", async () => {
    const request = vi.fn(async () => ({ release: async () => {} }));

    give(navigator, "wakeLock", { request });
    await open(at(13, 0));

    expect(request).toHaveBeenCalledExactlyOnceWith("screen");
  });

  it("should take the whole screen when asked to", async () => {
    const request = vi.fn(async () => {
      give(document, "fullscreenElement", document.documentElement);
      document.dispatchEvent(new Event("fullscreenchange"));
    });

    give(document, "fullscreenEnabled", true);
    give(document.documentElement, "requestFullscreen", request);
    await open(at(13, 0));
    expect(read("#full")).toEqual(["Full screen"]);
    await click("#full");
    expect(read("#full")).toEqual(["Leave full screen"]);
  });
});

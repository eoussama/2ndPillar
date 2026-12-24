import { onTestFinished } from "vitest";
import { FakeApi, read, settle, visit } from "./testing";



// The page is there for good, and would go on after the tests, once there is nothing to draw it on.
vi.mock("@solidjs/web", async (load) => {
  const web = await load<typeof import("@solidjs/web")>();

  return {
    ...web,
    render: (...args: Parameters<typeof web.render>) => {
      const dispose = web.render(...args);

      onTestFinished(dispose);

      return dispose;
    },
  };
});

// Each test loads the whole website again, which takes a while on a busy computer.
describe("main", { timeout: 20_000 }, () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => document.body.replaceChildren());

  it("should replace what introduces the page", async () => {
    new FakeApi().install();
    document.body.innerHTML = "<div id=\"app\"><p>This page needs JavaScript.</p></div>";

    await import("./main");
    await settle();

    expect(document.body.textContent).not.toContain("JavaScript");
    expect(document.documentElement.dataset.view).toEqual("page");
    expect(read("#app h1")).toEqual(["Prayer times in Rabat"]);
  });

  it("should be the screen of a mosque for who asks for it", async () => {
    visit("/?view=screen&city=14");
    new FakeApi().install();
    document.body.innerHTML = "<div id=\"app\"></div>";

    await import("./main");
    await settle();

    expect(document.documentElement.dataset.view).toEqual("screen");
    expect(read(".screen h1")).toEqual(["Prayer times in Tangier"]);
    expect(read("header")).toEqual([]);
  });

  it("should be what another website embeds", async () => {
    visit("/?view=widget&city=14");
    new FakeApi().install();
    document.body.innerHTML = "<div id=\"app\"></div>";

    await import("./main");
    await settle();

    expect(document.documentElement.dataset.view).toEqual("widget");
    expect(read(".widget h1")).toEqual(["Prayer times in Tangier · The Second Pillar"]);
    expect(read("header")).toEqual([]);
  });

  it.each([
    ["once it is built", true, "/", 1],
    ["on the screen of a mosque", true, "/?view=screen", 1],
    ["not while it is written", false, "/", 0],
    ["not on another website", true, "/?view=widget", 0],
  ])("should open without a connection: %s", async (_name, isBuilt, address, times) => {
    const register = vi.fn().mockResolvedValue(undefined);

    visit(address);
    vi.stubEnv("PROD", isBuilt);
    vi.stubGlobal("navigator", { languages: [], serviceWorker: { register } });
    new FakeApi().install();
    document.body.innerHTML = "<div id=\"app\"></div>";

    await import("./main");
    await settle();

    expect(register).toHaveBeenCalledTimes(times);
  });

  it("should not do anything on another page", async () => {
    await import("./main");

    expect(document.body.childElementCount).toEqual(0);
  });
});

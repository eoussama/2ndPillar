import { FakeApi, read, settle, visit } from "./testing";



describe("main", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => document.body.replaceChildren());

  it("should replace what introduces the page", async () => {
    new FakeApi().install();
    document.body.innerHTML = "<div id=\"app\"><p>This page needs JavaScript.</p></div>";

    await import("./main");
    await settle();

    expect(document.body.textContent).not.toContain("JavaScript");
    expect(document.documentElement.dataset.view).toEqual("page");
    expect(read("#app h1")).toEqual(["Prayer times in Tangier"]);
  });

  it("should be the screen of a mosque for who asks for it", async () => {
    visit("/?view=screen&city=1");
    new FakeApi().install();
    document.body.innerHTML = "<div id=\"app\"></div>";

    await import("./main");
    await settle();

    expect(document.documentElement.dataset.view).toEqual("screen");
    expect(read(".screen h1")).toEqual(["Prayer times in Rabat"]);
    expect(read("header")).toEqual([]);
  });

  it.each([[true, 1], [false, 0]])("should only open without a connection once it is built (%s)", async (isBuilt, times) => {
    const register = vi.fn().mockResolvedValue(undefined);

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

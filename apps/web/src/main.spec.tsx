import { FakeApi, read, settle } from "./testing";



describe("main", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => document.body.replaceChildren());

  it("should replace what introduces the page", async () => {
    new FakeApi().install();
    document.body.innerHTML = "<div id=\"app\"><p>This page needs JavaScript.</p></div>";

    await import("./main");
    await settle();

    expect(document.body.textContent).not.toContain("JavaScript");
    expect(read("#app h1")).toEqual(["Prayer times in Tangier"]);
  });

  it("should not do anything on another page", async () => {
    await import("./main");

    expect(document.body.childElementCount).toEqual(0);
  });
});

import { flush } from "solid-js";
import { getInstall, install, startWorker } from "./install";



describe("install", () => {
  const offer = () => {
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt: vi.fn(async () => {}) });

    dispatchEvent(event);
    flush();

    return event;
  };

  afterEach(() => {
    dispatchEvent(new Event("appinstalled"));
    flush();
  });

  it("should not be offered by the browsers that cannot do it", () => {
    expect(getInstall()).toBeUndefined();

    // There is nothing to ask for.
    install();
    expect(getInstall()).toBeUndefined();
  });

  it("should be up to the page to offer it", () => {
    const { defaultPrevented, prompt } = offer();

    expect(defaultPrevented).toBe(true);
    expect(getInstall()).toEqual("button");
    expect(prompt).not.toHaveBeenCalled();

    install();
    flush();
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(getInstall()).toBeUndefined();
  });

  it("should not be offered once it is done", () => {
    offer();
    dispatchEvent(new Event("appinstalled"));
    flush();

    expect(getInstall()).toBeUndefined();
  });

  it("should be explained on an iPhone, until it is done", () => {
    vi.stubGlobal("navigator", { standalone: false });
    expect(getInstall()).toEqual("menu");

    vi.stubGlobal("navigator", { standalone: true });
    expect(getInstall()).toBeUndefined();
  });

  it("should let the page open without a connection", async () => {
    const register = vi.fn().mockRejectedValue(new DOMException("Denied", "SecurityError"));

    vi.stubGlobal("navigator", { serviceWorker: { register } });
    startWorker();
    expect(register).toHaveBeenCalledWith(new URL("https://2ndpillar.example.com/worker.js"));

    vi.stubGlobal("navigator", {});
    expect(startWorker).not.toThrow();
  });
});

describe("worker", () => {
  const SITE = "https://2ndpillar.example.com/";

  /**
   * Stands for what the browser keeps for the website: files by their address.
   */
  const stores = new Map<string, Map<string, Response>>();
  const listeners: Record<string, (event: object) => void> = {};
  const [fetch, skipWaiting, claim] = [vi.fn(), vi.fn(), vi.fn()];

  // The server says that every file depends on who asks for it.
  const find = (files: Map<string, Response>, url: string, options?: CacheQueryOptions) => options?.ignoreVary ? files.get(url)?.clone() : undefined;
  const getKey = (request: Request | string) => typeof request === "string" ? request : request.url;
  const list = () => [...stores].map(([name, files]) => [name, [...files.keys()].map(url => url.replace(SITE, ""))]);

  const openStore = (name: string) => {
    const files = stores.get(name) ?? new Map<string, Response>();

    stores.set(name, files);

    return {
      match: async (request: Request | string, options?: CacheQueryOptions) => find(files, getKey(request), options),
      put: async (request: Request | string, response: Response) => void files.set(getKey(request), response),
      addAll: async (requests: Request[]) => {
        await Promise.all(requests.map(async request => files.set(request.url, await fetch(request))));
      },
    };
  };

  const caches = {
    open: async (name: string) => openStore(name),
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
  };

  // Runs one of its listeners, and waits for what it does.
  const tell = async (type: string) => {
    let work: Promise<unknown> | undefined;

    listeners[type]({ waitUntil: (promise: Promise<unknown>) => work = promise });
    await work;
  };

  // What it answers to a request, undefined when it is none of its business.
  const ask = async (path: string, { mode = "no-cors", destination = "", method = "GET" } = {}) => {
    let answer: Promise<Response> | undefined;

    const request = Object.defineProperties(new Request(new URL(path, SITE), { method }), { mode: { value: mode }, destination: { value: destination } });

    listeners.fetch({ request, respondWith: (promise: Promise<Response>) => answer = promise });

    const response = await answer;

    return response?.headers.get("location") ?? response?.text();
  };

  const visit = async (path: string) => ask(path, { mode: "navigate" });

  beforeEach(async () => {
    vi.resetModules();
    stores.clear();

    // Where its own file is, next to the first page.
    history.replaceState(null, "", "/worker.js");
    fetch.mockReset().mockImplementation(async (request: Request) => new Response(`Latest ${request.url.replace(SITE, "")}`));
    skipWaiting.mockReset();
    claim.mockReset();

    vi.stubGlobal("caches", caches);
    vi.stubGlobal("fetch", fetch);
    vi.stubGlobal("skipWaiting", skipWaiting);
    vi.stubGlobal("clients", { claim });
    vi.stubGlobal("files", ["./", "assets/index-1.js"]);
    vi.stubGlobal("version", "abc");
    vi.stubGlobal("addEventListener", (type: string, listener: (event: object) => void) => listeners[type] = listener);

    await import("./worker");
    await tell("install");
  });

  it("should keep the files of the website, and take over right away", async () => {
    expect(list()).toEqual([["2ndpillar:abc", ["", "assets/index-1.js"]]]);
    expect(fetch.mock.calls.map(([{ cache }]) => cache)).toEqual(["no-cache", "no-cache"]);
    expect(skipWaiting).toHaveBeenCalledTimes(1);

    ["2ndpillar:old", "other"].forEach(openStore);
    await tell("activate");
    expect(list().map(([name]) => name)).toEqual(["2ndpillar:abc", "other"]);
    expect(claim).toHaveBeenCalledTimes(1);
  });

  it("should not ask for the files it has", async () => {
    fetch.mockClear();

    expect(await ask("assets/index-1.js")).toEqual("Latest assets/index-1.js");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("should only add the fonts to them, once they are used", async () => {
    expect(await ask("assets/amiri.woff2", { destination: "font" })).toEqual("Latest assets/amiri.woff2");
    expect(await ask("icon-512.webp", { destination: "image" })).toEqual("Latest icon-512.webp");

    fetch.mockResolvedValue(new Response("", { status: 404 }));
    await ask("assets/gone.woff2", { destination: "font" });

    expect(list()).toEqual([["2ndpillar:abc", ["", "assets/index-1.js", "assets/amiri.woff2"]]]);
  });

  it("should open the latest page", async () => {
    fetch.mockResolvedValue(new Response("Newer"));

    expect(await visit("?city=14")).toEqual("Newer");

    // The one that is kept goes along with the files that are.
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await visit("")).toEqual("Latest ");
  });

  it("should open the one it has without a connection", async () => {
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await visit("?city=14")).toEqual("Latest ");
  });

  it("should keep the page of a city once it was visited", async () => {
    await visit("fr/tanger/?lang=ary");
    fetch.mockResolvedValue(new Response("", { status: 404 }));
    await visit("fr/atlantis/");
    expect(list()).toEqual([["2ndpillar:abc", ["", "assets/index-1.js", "fr/tanger/"]]]);

    fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await visit("fr/tanger/")).toEqual("Latest fr/tanger/?lang=ary");
    expect(await visit("fr/rabat/")).toEqual(SITE);
  });

  it("should open the one it has when the connection takes too long", async () => {
    let answer!: (response: Response) => void;

    fetch.mockReturnValue(new Promise(resolve => answer = resolve));

    const page = visit("");

    await vi.advanceTimersByTimeAsync(4_000);
    expect(await page).toEqual("Latest ");
    answer(new Response(""));
  });

  it("should wait for as long as it takes when it has none", async () => {
    stores.clear();

    let answer!: (response: Response) => void;

    fetch.mockReturnValue(new Promise(resolve => answer = resolve));

    const page = visit("");

    await vi.advanceTimersByTimeAsync(10_000);
    answer(new Response("At last"));
    expect(await page).toEqual("At last");
  });

  it.each(["api", "api/v1/timings", "api/docs", "docs", "docs/", "docs?a", "healthz", "https://example.com/"])("should leave %s alone", async (path) => {
    expect(await visit(path)).toBeUndefined();
    expect(await ask(path)).toBeUndefined();
  });

  it("should leave what is sent alone", async () => {
    expect(await ask("", { method: "POST" })).toBeUndefined();
    expect(await ask("apis")).toEqual("Latest apis");
    expect(await ask("fr/api/")).toEqual("Latest fr/api/");
  });
});

/**
 * @description
 * What runs apart from the page, for it to open without a connection. It only deals with the files
 * of the website: the page keeps what it loads from the API on its own.
 */
type TWorker = Pick<typeof globalThis, "caches" | "fetch"> & {
  location: Location;
  clients: { claim: () => Promise<void> };
  skipWaiting: () => Promise<void>;
  addEventListener: {
    (type: "activate" | "install", listener: (event: { waitUntil: (work: Promise<unknown>) => void }) => void): void;
    (type: "fetch", listener: (event: { request: Request; respondWith: (response: Promise<Response>) => void }) => void): void;
  };

  /**
   * @description
   * The files of the website, which the build lists.
   */
  files: string[];

  /**
   * @description
   * What tells a build apart from the others.
   */
  version: string;
};

const worker = globalThis as unknown as TWorker;

const PREFIX = "2ndpillar:";
const CACHE = `${PREFIX}${worker.version}`;
const ROOT = new URL("./", worker.location.href);

/**
 * @description
 * What is on the address of the website without being part of it, such as when the API is.
 */
const OTHERS = /^(?:api|docs|healthz)(?:\/|$)/;

/**
 * @description
 * How long to wait for a page on a slow connection when there is one already, in milliseconds.
 */
const PATIENCE = 4_000;

/**
 * @description
 * How to look for a file: it is the same one for whoever asks for it, even when the server says
 * that it may depend on it.
 */
const ANYONE = { ignoreVary: true };

/**
 * @description
 * Gets a file of the website, from the device when it is there: another version of it would go by
 * another name. The fonts only are once a page used them.
 *
 * @param request What is asked for.
 * @returns The file.
 */
async function getFile(request: Request): Promise<Response> {
  const cache = await worker.caches.open(CACHE);
  const kept = await cache.match(request, ANYONE);

  if (kept) {
    return kept;
  }

  const response = await worker.fetch(request);

  if (response.ok && request.destination === "font") {
    await cache.put(request, response.clone());
  }

  return response;
}

/**
 * @description
 * Gets a page of the website, which is the latest one unless there is no connection, or barely.
 *
 * @param request What is asked for.
 * @returns The page.
 */
async function getPage(request: Request): Promise<Response> {
  const loading = worker.fetch(request);

  const soon = await Promise.race([
    loading.catch(() => undefined),
    new Promise<undefined>(resolve => setTimeout(resolve, PATIENCE, undefined)),
  ]);

  return soon ?? await worker.caches.match(ROOT.href, ANYONE) ?? loading;
}

worker.addEventListener("install", (event) => {
  const load = async () => {
    const cache = await worker.caches.open(CACHE);

    // The browser may still have the files of the previous version that go by the same name.
    await cache.addAll(worker.files.map(file => new Request(new URL(file, ROOT), { cache: "no-cache" })));
    await worker.skipWaiting();
  };

  event.waitUntil(load());
});

worker.addEventListener("activate", (event) => {
  const clean = async () => {
    const names = await worker.caches.keys();

    await Promise.all(names.filter(name => name.startsWith(PREFIX) && name !== CACHE).map(async name => worker.caches.delete(name)));
    await worker.clients.claim();
  };

  event.waitUntil(clean());
});

worker.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET" || !request.url.startsWith(ROOT.href) || OTHERS.test(request.url.slice(ROOT.href.length).split(/[?#]/)[0])) {
    return;
  }

  event.respondWith(request.mode === "navigate" ? getPage(request) : getFile(request));
});

export {};

import type { INestApplication } from "@nestjs/common";
import process from "node:process";



describe("main", () => {
  let app: INestApplication | undefined;
  let listen: jest.SpyInstance;
  let close: jest.SpyInstance;
  let log: jest.SpyInstance;
  let error: jest.SpyInstance;
  let exit: jest.SpyInstance;

  /**
   * @description
   * Runs the file that starts the API, on a random port.
   *
   * @param connect Stands for the connection to Redis.
   * @returns A promise that resolves once it has nothing left to do.
   */
  const run = async (connect: () => Promise<void>) => {
    jest.resetModules();

    const { Logger } = await import("@nestjs/common");
    const { NestApplication } = await import("@nestjs/core");
    const { CacheService } = await import("./modules");
    const { listen: start } = NestApplication.prototype;

    Logger.overrideLogger(false);
    log = jest.spyOn(Logger, "log").mockImplementation();
    error = jest.spyOn(Logger, "error").mockImplementation();
    jest.spyOn(CacheService.prototype, "connect").mockImplementation(connect);
    close = jest.spyOn(NestApplication.prototype, "close");

    const done = new Promise<void>((resolve) => {
      exit = jest.spyOn(process, "exit").mockImplementation((() => resolve()) as () => never);

      listen = jest.spyOn(NestApplication.prototype, "listen").mockImplementation(async function (this: INestApplication, ...options) {
        await start.apply(this, options);
        [app] = listen.mock.contexts;
        setImmediate(resolve);
      });
    });

    await import("./main");
    await done;
  };

  beforeEach(() => {
    Object.assign(process.env, { API_PORT: "0", HISTORY_PATH: ":memory:", HABOUS_URL: "http://127.0.0.1:1" });
  });

  afterEach(async () => {
    await app?.close();
    app = undefined;
    jest.restoreAllMocks();

    for (const name of ["API_PORT", "HISTORY_PATH", "HABOUS_URL"]) {
      delete process.env[name];
    }
  });

  it("should serve the API and its documentation once Redis is reachable", async () => {
    const listeners = process.listenerCount("SIGTERM");

    await run(async () => {});

    const url = await app?.getUrl();

    expect((await fetch(`${url}/api/v1`)).status).toEqual(200);
    expect((await fetch(`${url}/api/docs`)).status).toEqual(200);

    // It neither reads what it is sent, nor stops without closing what is open.
    expect((await fetch(`${url}/api/v1`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" })).status).toEqual(404);
    expect(process.listenerCount("SIGTERM")).toEqual(listeners + 1);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("http://localhost:0/api/v1"), "Bootstrap");
    expect(log).toHaveBeenCalledWith(expect.stringContaining("http://localhost:0/api/docs"), "Bootstrap");
    expect(exit).not.toHaveBeenCalled();
  });

  it("should stop when Redis is not, and tell how to fix it", async () => {
    await run(async () => {
      throw new Error("connect ECONNREFUSED 127.0.0.1:6379");
    });

    expect(error).toHaveBeenCalledWith(expect.stringMatching(/REDIS_URL.*connect ECONNREFUSED 127\.0\.0\.1:6379/), "Bootstrap");
    expect(close).toHaveBeenCalled();
    expect(listen).not.toHaveBeenCalled();
    expect(exit).toHaveBeenCalledWith(1);
  });
});

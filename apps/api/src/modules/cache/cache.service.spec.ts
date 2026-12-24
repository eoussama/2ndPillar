import type { Redis } from "ioredis";
import { Logger } from "@nestjs/common";
import { CacheService } from "./cache.service";



describe("cacheService", () => {
  const redis = { status: "ready", on: jest.fn(), get: jest.fn(), set: jest.fn(), ping: jest.fn(), connect: jest.fn(), disconnect: jest.fn() };
  let service: CacheService;
  let warn: jest.SpyInstance;

  beforeEach(() => {
    jest.resetAllMocks();
    warn = jest.spyOn(Logger.prototype, "warn").mockImplementation();
    service = new CacheService(redis as unknown as Redis);
  });

  afterEach(() => jest.restoreAllMocks());

  it("should keep values as JSON for a while", async () => {
    redis.set.mockResolvedValue("OK");
    redis.get.mockResolvedValueOnce("{\"id\":1}").mockResolvedValueOnce(null);

    await service.set("key", { id: 1 }, 5000);

    expect(redis.set).toHaveBeenCalledWith("key", "{\"id\":1}", "PX", 5000);
    expect(await service.get("key")).toEqual({ id: 1 });
    expect(await service.get("other")).toBeNull();
  });

  it("should do without Redis, reporting it once", async () => {
    redis.set.mockResolvedValueOnce("OK").mockRejectedValue(new Error("Connection is closed."));
    redis.get.mockRejectedValue(new Error("Connection is closed."));

    await service.set("key", 1, 5000);
    expect(warn).not.toHaveBeenCalled();

    await expect(service.set("key", 1, 5000)).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);

    expect(await service.get("key")).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("should report what could not be read", async () => {
    redis.get.mockRejectedValue(new Error("Connection is closed."));
    await service.get("key");

    expect(warn).toHaveBeenCalledWith("Redis failed: Connection is closed.");
  });

  it("should report it again when it fails after having worked", async () => {
    const [[event, listener]] = redis.on.mock.calls;

    listener(new Error("connect ECONNREFUSED"));
    listener(new Error("connect ECONNREFUSED"));

    expect(event).toEqual("error");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith("Redis failed: connect ECONNREFUSED");

    redis.get.mockResolvedValue(null);
    await service.get("key");
    listener(new Error("connect ECONNREFUSED"));

    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("should not trip over a value that is not JSON", async () => {
    redis.get.mockResolvedValue("{");

    expect(await service.get("key")).toBeNull();
  });

  it("should tell whether Redis is reachable", async () => {
    redis.ping.mockResolvedValueOnce("PONG").mockRejectedValueOnce(new Error("Connection is closed."));

    expect(await service.isUp()).toBe(true);
    expect(await service.isUp()).toBe(false);
  });

  it("should fail to connect when Redis is unreachable", async () => {
    redis.status = "wait";
    redis.connect.mockRejectedValue(new Error("connect ECONNREFUSED"));

    await expect(service.connect()).rejects.toThrow("ECONNREFUSED");
    expect(redis.ping).not.toHaveBeenCalled();
  });

  it("should only connect once, and make sure Redis answers", async () => {
    redis.status = "wait";
    await service.connect();

    redis.status = "ready";
    await service.connect();

    expect(redis.connect).toHaveBeenCalledTimes(1);
    expect(redis.ping).toHaveBeenCalledTimes(2);

    redis.ping.mockRejectedValue(new Error("NOAUTH Authentication required."));
    await expect(service.connect()).rejects.toThrow("NOAUTH");
  });

  it("should disconnect as the application stops", () => {
    service.onModuleDestroy();

    expect(redis.disconnect).toHaveBeenCalledTimes(1);
  });
});

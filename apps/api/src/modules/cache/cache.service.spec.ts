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
    redis.get.mockRejectedValue(new Error("Connection is closed."));
    redis.set.mockRejectedValue(new Error("Connection is closed."));

    expect(await service.get("key")).toBeNull();
    await expect(service.set("key", 1, 5000)).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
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
  });
});

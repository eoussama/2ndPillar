import { Logger } from "@nestjs/common";
import { ResilientThrottlerStorage } from "./throttler.config";



describe("resilientThrottlerStorage", () => {
  const record = { totalHits: 1, timeToExpire: 60, isBlocked: false, timeToBlockExpire: 0 };
  const primary = { increment: jest.fn() };
  const fallback = { increment: jest.fn() };
  let warn: jest.SpyInstance;

  beforeEach(() => {
    jest.resetAllMocks();
    warn = jest.spyOn(Logger.prototype, "warn").mockImplementation();
    fallback.increment.mockResolvedValue({ ...record, totalHits: 2 });
  });

  afterEach(() => jest.restoreAllMocks());

  it("should count in Redis", async () => {
    primary.increment.mockResolvedValue(record);

    expect(await new ResilientThrottlerStorage(primary, fallback).increment("key", 60_000, 5, 60_000, "default")).toEqual(record);
    expect(primary.increment).toHaveBeenCalledWith("key", 60_000, 5, 60_000, "default");
    expect(fallback.increment).not.toHaveBeenCalled();
  });

  it("should keep counting in memory while Redis is down, reporting it once per outage", async () => {
    const now = jest.spyOn(Date, "now").mockReturnValue(0);
    const storage = new ResilientThrottlerStorage(primary, fallback);
    const send = async (time: number) => {
      now.mockReturnValue(time);

      return (await storage.increment("key", 60_000, 5, 60_000, "default")).totalHits;
    };

    primary.increment
      .mockRejectedValueOnce(new Error("down"))
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValueOnce(record)
      .mockRejectedValueOnce(new Error("down"));

    expect([await send(0), await send(5_000), await send(10_000), await send(10_001)]).toEqual([2, 2, 1, 2]);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledWith("Counting requests in memory, Redis failed: down");
  });

  it("should leave Redis alone for a while after it failed", async () => {
    const now = jest.spyOn(Date, "now").mockReturnValue(0);
    const storage = new ResilientThrottlerStorage(primary, fallback);

    primary.increment.mockRejectedValue(new Error("Command timed out"));

    for (const time of [0, 1, 4_999, 5_000]) {
      now.mockReturnValue(time);
      await storage.increment("key", 60_000, 5, 60_000, "default");
    }

    expect(primary.increment).toHaveBeenCalledTimes(2);
    expect(fallback.increment).toHaveBeenCalledTimes(4);
  });
});

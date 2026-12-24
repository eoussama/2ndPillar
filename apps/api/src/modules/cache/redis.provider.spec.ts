import type { FactoryProvider } from "@nestjs/common";
import type { Redis } from "ioredis";
import { redisProvider } from "./redis.provider";



describe("redis", () => {
  let redis: Redis;

  beforeEach(() => {
    process.env.REDIS_URL = "redis://redis.example.com:6380/2";
    redis = (redisProvider as FactoryProvider).useFactory();
  });

  afterEach(() => {
    delete process.env.REDIS_URL;
    redis.disconnect();
  });

  it("should not connect before it is told to", () => {
    expect(redis.status).toEqual("wait");
    expect(redis.options).toMatchObject({ host: "redis.example.com", port: 6380, db: 2, keyPrefix: "2ndpillar:" });
  });

  it("should fail right away rather than make requests wait", async () => {
    expect(redis.options).toMatchObject({ enableOfflineQueue: false, connectTimeout: 5000, commandTimeout: 1000 });
  });

  it("should try again less and less often, but never give up", () => {
    const wait = (attempt: number) => redis.options.retryStrategy?.(attempt);

    expect([1, 2, 20, 21, 1000].map(wait)).toEqual([250, 500, 5000, 5000, 5000]);
  });
});

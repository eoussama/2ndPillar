import type { CacheService } from "../cache";
import type { HabousService, THabousStatus } from "../habous";
import type { HistoryService } from "../history";
import { NOW } from "../../testing";
import { HealthController } from "./health.controller";



describe("healthController", () => {
  const check = async ({ redis = true, history = true, ...habous }: { redis?: boolean; history?: boolean } & Partial<THabousStatus> = {}) => new HealthController(
    { isUp: async () => redis } as CacheService,
    { getStatus: () => ({ loadedAt: NOW, stale: false, ...habous }) } as HabousService,
    { isUp: () => history } as HistoryService,
  ).index();

  it("should be fine when everything is", async () => {
    expect(await check()).toEqual({
      status: "ok",
      release: "dev",
      redis: true,
      history: true,
      habous: { loadedAt: "2026-12-23T10:30:00.000Z", stale: false },
    });
  });

  it("should tell what is wrong", async () => {
    expect(await check({ redis: false })).toMatchObject({ status: "degraded", redis: false });
    expect(await check({ history: false })).toMatchObject({ status: "degraded", history: false });
    expect(await check({ stale: true })).toMatchObject({ status: "degraded", habous: { stale: true } });
  });

  it("should tell when nothing was loaded yet", async () => {
    expect((await check({ loadedAt: null })).habous.loadedAt).toBeNull();
  });
});

import type { TStartedApi } from "@2ndpillar/testing";
import { startApi } from "@2ndpillar/testing";
import { describeBuild } from "../support/api";



describeBuild("limits", () => {
  const LIMIT = 5;
  const started = new AsyncDisposableStack();

  let first: TStartedApi;
  let second: TStartedApi;

  const send = async ({ url }: TStartedApi, path: string, count: number) =>
    Promise.all(Array.from({ length: count }, async () => (await fetch(`${url}${path}`)).status));

  beforeAll(async () => {
    const limits = { API_THROTTLE_BURST_LIMIT: String(LIMIT), API_THROTTLE_BURST_TTL: "60000" };

    first = await startApi(limits);
    started.defer(first.stop);
    second = await startApi({ ...limits, REDIS_URL: first.redis });
    started.defer(second.stop);
  });

  afterAll(async () => started.disposeAsync());

  it("should be shared by every instance", async () => {
    expect(await send(first, "/api/v1/date", LIMIT)).toEqual(Array.from({ length: LIMIT }).fill(200));

    const response = await fetch(`${second.url}/api/v1/date`);

    expect(response.status).toEqual(429);
    expect(await response.json()).toMatchObject({ success: false, error: { code: "TOO_MANY_REQUESTS" } });
  });

  it("should not get in the way of calendar apps nor of health checks", async () => {
    expect(new Set(await send(first, "/api/v1/ical/events.ics", LIMIT * 2))).toEqual(new Set([200]));
    expect(new Set(await send(first, "/healthz", LIMIT * 2))).toEqual(new Set([200]));
  });
});

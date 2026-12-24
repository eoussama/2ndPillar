import type { INestApplication } from "@nestjs/common";
import { startApp } from "../testing";



describe("app throttling", () => {
  let app: INestApplication;
  let url: string;

  const send = async (path: string, count: number, headers: Record<string, string> = {}, base = url) => {
    const statuses: number[] = [];

    for (let index = 0; index < count; index++) {
      statuses.push((await fetch(`${base}${path}`, { headers })).status);
    }

    return statuses;
  };

  beforeAll(async () => {
    ({ app, url } = await startApp({
      // Refuses to connect: tests do not depend on the website of the Ministry of Habous.
      HABOUS_URL: "http://127.0.0.1:1",
      API_THROTTLE_TTL: "60000",
      API_THROTTLE_LIMIT: "2",
      API_THROTTLE_FEED_LIMIT: "4",
    }));
  });

  afterAll(async () => app.close());

  it("should wrap throttled requests", async () => {
    expect(await send("/api/v1", 2)).toEqual([200, 200]);

    const response = await fetch(`${url}/api/v1`);

    expect(response.status).toEqual(429);
    expect(response.headers.get("cache-control")).toEqual("no-store");
    expect(await response.json()).toEqual({
      success: false,
      error: { status: 429, code: "TOO_MANY_REQUESTS", message: "Too many requests", details: [] },
      result: null,
    });
  });

  it("should not let a made up address get around the limit", async () => {
    const statuses = [];

    for (const address of ["1.1.1.1", "2.2.2.2", "3.3.3.3"]) {
      statuses.push(...await send("/api/v1/date?date=2024-07-07", 1, { "X-Forwarded-For": address }));
    }

    expect(statuses).toEqual([200, 200, 429]);
  });

  it("should follow the address told by a proxy that is trusted", async () => {
    const trusting = await startApp({ API_TRUST_PROXY: "1" });
    const read = async (address: string) =>
      (await fetch(`${trusting.url}/api/v1/date?date=2024-07-07`, { headers: { "X-Forwarded-For": address } })).status;

    // The last address is the one the proxy adds, the others are whatever the visitor says.
    expect(await read("9.9.9.9, 1.1.1.1")).toEqual(200);
    expect(await read("8.8.8.8, 1.1.1.1")).toEqual(200);
    expect(await read("7.7.7.7, 1.1.1.1")).toEqual(429);
    expect(await read("9.9.9.9, 2.2.2.2")).toEqual(200);

    await trusting.app.close();
    delete process.env.API_TRUST_PROXY;
  });

  it("should give calendar feeds a limit of their own", async () => {
    expect(await send("/api/v1/ical/events.ics", 5)).toEqual([200, 200, 200, 200, 429]);
  });

  it("should not take too many requests at once, besides those for the calendar feeds", async () => {
    const strict = await startApp({ API_THROTTLE_LIMIT: "100", API_THROTTLE_FEED_LIMIT: "100", API_THROTTLE_BURST_LIMIT: "2", API_THROTTLE_BURST_TTL: "60000" });

    expect(await send("/api/v1", 3, {}, strict.url)).toEqual([200, 200, 429]);
    expect(await send("/api/v1/ical/events.ics", 3, {}, strict.url)).toEqual([200, 200, 200]);

    await strict.app.close();
  });

  it("should never limit the health check", async () => {
    expect(new Set(await send("/healthz", 10))).toEqual(new Set([200]));
  });
});

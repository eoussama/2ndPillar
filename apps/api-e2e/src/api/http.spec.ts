import { Buffer } from "node:buffer";
import { once } from "node:events";
import { get } from "node:http";
import { getUrl, useApi } from "../support/api";
import { request } from "../support/client";



/**
 * @description
 * Asks the API for something the way a browser does: `fetch` neither lets what it already
 * has be mentioned as such, nor what it receives be read before it is decompressed.
 *
 * @param path The path.
 * @param headers The headers of the request.
 * @returns The response.
 */
async function read(path: string, headers: Record<string, string>) {
  const [response] = await once(get(getUrl(path), { headers }), "response");
  const chunks: Buffer[] = await response.toArray();

  return { status: response.statusCode, headers: response.headers, size: Buffer.concat(chunks).length };
}

useApi(3995);

describe("http", () => {
  it("should let any website use it", async () => {
    const response = await request("/api/v1", { headers: { Origin: "https://example.com" } });
    const preflight = await request("/api/v1", {
      method: "OPTIONS",
      headers: { "Origin": "https://example.com", "Access-Control-Request-Method": "GET" },
    });

    expect(response.headers.get("access-control-allow-origin")).toEqual("*");
    expect(response.headers.get("cross-origin-resource-policy")).toEqual("cross-origin");
    expect(preflight.status).toEqual(204);
    expect(preflight.headers.get("access-control-allow-methods")).toEqual("GET,HEAD");
  });

  it("should only let a browser read what it sends", async () => {
    const { headers } = await request("/api/v1");

    expect(headers.get("content-security-policy")).toEqual("default-src 'none';frame-ancestors 'none'");
    expect(headers.get("x-content-type-options")).toEqual("nosniff");
    expect(headers.has("x-powered-by")).toBe(false);
  });

  it("should not send again what did not change", async () => {
    for (const path of ["/api/v1/calendar/1448/6", "/api/v1/ical/events.ics"]) {
      const response = await request(path);
      const again = await read(path, { "If-None-Match": response.headers.get("etag") ?? "" });

      expect(response.headers.get("cache-control")).toMatch(/^public, max-age=\d+$/);
      expect(again).toMatchObject({ status: 304, size: 0 });
    }
  });

  it("should compress what is worth it", async () => {
    const compressed = await read("/api/v1/calendar/1448/6", { "Accept-Encoding": "gzip" });
    const whole = await read("/api/v1/calendar/1448/6", { "Accept-Encoding": "identity" });

    expect(compressed.headers["content-encoding"]).toEqual("gzip");
    expect(whole.headers).not.toHaveProperty("content-encoding");
    expect(compressed.size).toBeLessThan(whole.size / 4);
  });

  it("should wrap what does not exist", async () => {
    const response = await request("/api/v1/nothing");

    expect(response.status).toEqual(404);
    expect(await response.json()).toEqual({
      success: false,
      error: { status: 404, code: "NOT_FOUND", message: "Cannot GET /api/v1/nothing", details: [] },
      result: null,
    });
  });

  it("should not let anything be written", async () => {
    expect((await request("/api/v1/date", { method: "POST", body: "{}" })).status).toEqual(404);
  });
});

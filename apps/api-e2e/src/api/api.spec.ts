import { once } from "node:events";
import process from "node:process";
import { start, URL } from "../support/server";



const request = async (path: string) => fetch(`${URL}${path}`);
const json = async (path: string) => JSON.parse(await (await request(path)).text());

describe("aPI", () => {
  it("should return the index within the response wrapper", async () => {
    const response = await request("/api/v1");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ success: true, error: null, result: { name: "The Second Pillar" } });
  });

  it("should convert dates", async () => {
    const body = await json("/api/v1/date?date=2024-07-07");

    expect(body.result.gregorian.date).toEqual("2024-07-07");
    expect(body.result.hijri.year).toEqual(1446);
  });

  it("should reach Redis", async () => {
    const body = await json("/healthz");

    expect(body.redis).toBe(true);
  });

  it("should come with months to start with", async () => {
    const { result: months } = await json("/api/v1/timings/months");
    const { result: table } = await json("/api/v1/timings/month?year=2026&month=10");

    expect(months[0]).toMatchObject({ year: 2026, month: { number: 10 } });
    expect(months.length).toBeGreaterThanOrEqual(3);
    expect(table.days).toHaveLength(31);

    // The announced date, which is not the calculated one.
    expect(table.days[12].date.hijri.date).toEqual("1448-05-01");
  });

  it("should serve a calendar to subscribe to", async () => {
    const response = await request("/api/v1/ical/events.ics?lang=en");

    expect(response.headers.get("content-type")).toEqual("text/calendar; charset=utf-8");
    expect(await response.text()).toMatch(/^BEGIN:VCALENDAR\r\n[\s\S]+END:VCALENDAR\s*$/);
  });

  it("should document itself", async () => {
    const body = await json("/api/docs/openapi.json");

    expect(body.info.title).toEqual("The Second Pillar");
  });
});

// Only what is built here can be started without Redis.
(process.env.E2E_URL ? describe.skip : describe)("API without Redis", () => {
  it("should refuse to start", async () => {
    // Nothing listens on the port 1.
    const server = start({ API_PORT: "3998", REDIS_URL: "redis://127.0.0.1:1" });
    let output = "";

    server.stdout?.on("data", chunk => output += chunk);
    server.stderr?.on("data", chunk => output += chunk);

    const [code] = await once(server, "close");

    expect(code).toBe(1);
    expect(output).toContain("Redis is needed to start");
  }, 30_000);
});

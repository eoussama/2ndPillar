import { INestApplication } from "@nestjs/common";
import ICAL from "ical.js";

import { buildHijriSource, buildMonthSource, MemoryCacheService, NOW, startApp } from "../testing";



describe("app", () => {
  let app: INestApplication;
  let cache: MemoryCacheService;
  let url: string;

  const request = async (path: string, headers: Record<string, string> = {}) => {
    const response = await fetch(`${url}${path}`, { headers });

    return { status: response.status, headers: response.headers, type: response.headers.get("content-type"), body: await response.text() };
  };

  const json = async (path: string) => {
    const response = await request(path);

    return { status: response.status, body: JSON.parse(response.body) };
  };

  beforeAll(async () => {
    const real = globalThis.fetch;

    jest.spyOn(Date, "now").mockReturnValue(NOW);

    // Stands for the website of the Ministry of Habous.
    jest.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const target = String(input);

      if (target.startsWith("http://127.0.0.1")) {
        return real(input, init);
      }

      if (target.endsWith("/data/hijri.js")) {
        return new Response(buildHijriSource());
      }

      if (target.endsWith("/data/horaires-2026-12.js")) {
        return new Response(buildMonthSource());
      }

      return new Response("", { status: 404 });
    });

    ({ app, cache, url } = await startApp({ API_THROTTLE_LIMIT: "100000", API_THROTTLE_BURST_LIMIT: "100000", API_THROTTLE_FEED_LIMIT: "100000" }));
  });

  afterAll(async () => {
    await app.close();
    jest.restoreAllMocks();
  });

  describe("response wrapper", () => {
    it("should wrap results", async () => {
      const { status, body } = await json("/api/v1");

      expect(status).toEqual(200);
      expect(Object.keys(body)).toEqual(["success", "error", "result"]);
      expect(body.success).toBe(true);
      expect(body.error).toBeNull();
      expect(body.result.name).toEqual("The Second Pillar");
      expect(body.result.version).toEqual("1");
    });

    it("should wrap validation errors", async () => {
      const { status, body } = await json("/api/v1/date?date=tomorrow");

      expect(status).toEqual(400);
      expect(body).toEqual({
        success: false,
        error: {
          status: 400,
          code: "BAD_REQUEST",
          message: "Validation failed",
          details: ["date must be formatted as YYYY-MM-DD"],
        },
        result: null,
      });
    });

    it("should wrap routes that do not exist", async () => {
      const { status, body } = await json("/api/v1/zakat");

      expect(status).toEqual(404);
      expect(body.success).toBe(false);
      expect(body.error.code).toEqual("NOT_FOUND");
      expect(body.result).toBeNull();
    });

    it("should version the routes", async () => {
      expect((await json("/api/v2/date")).status).toEqual(404);
      expect((await json("/api/date")).status).toEqual(404);
    });
  });

  describe("date", () => {
    it("should only take dates that are written as expected", async () => {
      for (const date of ["2026-12-23T00:00", "on 2026-12-23", "23-12-2026"]) {
        expect((await json(`/api/v1/date?date=${date}`)).body.error.message).toEqual("Validation failed");
      }
    });

    it("should get the current date", async () => {
      const { status, body } = await json("/api/v1/date");

      expect(status).toEqual(200);
      expect(body.result.gregorian.date).toEqual("2026-12-23");
      expect(body.result.hijri.date).toEqual("1448-07-13");
      expect(body.result.hijri.month.name.ar).toEqual("رجب");
      expect(body.result.estimated).toBe(false);
    });

    it("should get a target date", async () => {
      expect((await json("/api/v1/date?date=2026-11-11")).body.result.hijri.date).toEqual("1448-06-01");
    });

    it("should convert dates both ways", async () => {
      expect((await json("/api/v1/date/convert?date=2026-12-23")).body.result.hijri.date).toEqual("1448-07-13");
      expect((await json("/api/v1/date/convert?date=1448-07-13&from=hijri")).body.result.gregorian.date).toEqual("2026-12-23");
    });

    it("should reject conversions that are not valid", async () => {
      expect((await json("/api/v1/date/convert")).status).toEqual(400);
      expect((await json("/api/v1/date/convert?date=1448-07-13&from=julian")).status).toEqual(400);
      expect((await json("/api/v1/date/convert?date=1448-06-31&from=hijri")).body.error.message).toEqual("1448-06-31 is not a Hijri date");
    });

    it("should list the notable dates", async () => {
      const { status, body } = await json("/api/v1/date/events?year=1448");

      expect(status).toEqual(200);
      expect(body.result.map((event: { id: string }) => event.id)).toContain("eid-al-fitr");
      expect((await json("/api/v1/date/events?year=1")).status).toEqual(400);
    });
  });

  describe("calendar", () => {
    it("should get the current month", async () => {
      const { status, body } = await json("/api/v1/calendar");

      expect(status).toEqual(200);
      expect(body.result.year).toEqual(1448);
      expect(body.result.month.number).toEqual(7);
      expect(body.result.days.length).toEqual(body.result.length);
    });

    it("should get a year and a month", async () => {
      expect((await json("/api/v1/calendar/1448")).body.result.months.length).toEqual(12);
      expect((await json("/api/v1/calendar/1448/6")).body.result.start).toEqual("2026-11-11");
    });

    it("should reject years and months that are not valid", async () => {
      expect((await json("/api/v1/calendar/1448/13")).status).toEqual(400);
      expect((await json("/api/v1/calendar/first")).status).toEqual(400);
      expect((await json("/api/v1/calendar/2026")).status).toEqual(400);
    });
  });

  describe("timings", () => {
    it("should get the prayer times of a day", async () => {
      const { status, body } = await json("/api/v1/timings?city=94&date=2026-12-05");

      expect(status).toEqual(200);
      expect(body.result.city).toMatchObject({ id: 94, name: "تاهلة", names: { en: "Tahla" } });
      expect(body.result.timezone).toEqual("GMT");
      expect(body.result.date.gregorian.date).toEqual("2026-12-05");
      expect(body.result.sunrise).toEqual("07:05");
      expect(body.result.prayers).toEqual({ fajr: "06:05", dhuhr: "12:05", asr: "15:05", maghrib: "17:05", isha: "19:05" });
    });

    it("should get the prayer times of a month", async () => {
      const { status, body } = await json("/api/v1/timings/month");

      expect(status).toEqual(200);
      expect(body.result.city.id).toEqual(1);
      expect(body.result.days.length).toEqual(31);
    });

    it("should get the prayer times of several days", async () => {
      const { status, body } = await json("/api/v1/timings/range?city=94&from=2026-12-05&to=2026-12-06");

      expect(status).toEqual(200);
      expect(body.result).toMatchObject({ city: { id: 94 }, from: "2026-12-05", to: "2026-12-06" });
      expect(body.result.days.map((day: { sunrise: string }) => day.sunrise)).toEqual(["07:05", "07:06"]);
      expect((await json("/api/v1/timings/range")).body.result).toMatchObject({ city: { id: 1 }, from: "2026-12-23", to: "2026-12-29" });
    });

    it("should get them as a file", async () => {
      const { status, headers, type } = await request("/api/v1/timings/range.csv?lang=en");
      const read = async (query: string) => {
        // The mark at the start is left out of a text.
        const bytes = new Uint8Array(await (await fetch(`${url}/api/v1/timings/range.csv?${query}`)).arrayBuffer());

        expect([...bytes.slice(0, 3)]).toEqual([0xEF, 0xBB, 0xBF]);

        return new TextDecoder().decode(bytes).split("\r\n");
      };

      expect([status, type]).toEqual([200, "text/csv; charset=utf-8"]);
      expect(headers.get("content-disposition")).toEqual("attachment; filename=\"prayer-times.csv\"");
      expect(headers.get("cache-control")).toEqual("public, max-age=60");

      expect(await read("lang=en&from=2026-12-24&to=2026-12-25")).toEqual([
        "Date,Day,Hijri date,Fajr,Sunrise,Dhuhr,Asr,Maghrib,Isha,Time zone",
        "2026-12-24,Thursday,1448-07-14,05:24,06:24,12:24,15:24,17:24,19:24,GMT",
        "2026-12-25,Friday,1448-07-15,05:25,06:25,12:25,15:25,17:25,19:25,GMT",
        "",
      ]);

      expect((await read("lang=fr&separator=semicolon"))[0]).toEqual("Date;Jour;Date hégirienne;Fajr;Lever du soleil;Dohr;Asr;Maghrib;Icha;Fuseau horaire");
      expect((await read("separator=tab"))[0].split("\t").slice(0, 4)).toEqual(["التاريخ", "اليوم", "التاريخ الهجري", "الفجر"]);
    });

    it("should reject days that are not valid", async () => {
      for (const query of ["from=tomorrow", "to=2026-12-32", "from=2026-12-23&to=2026-12-22", "to=2027-12-23", "from=2026-12-23&from=2026-12-24"]) {
        expect((await json(`/api/v1/timings/range?${query}`)).status).toEqual(400);
        expect((await json(`/api/v1/timings/range.csv?${query}`)).status).toEqual(400);
      }

      expect((await json("/api/v1/timings/range?from=2027-02-01")).status).toEqual(404);
      expect((await json("/api/v1/timings/range.csv?separator=pipe")).body.error.details).toEqual(["separator must be one of comma, semicolon, tab"]);
      expect((await json("/api/v1/timings/range.csv?lang=de")).status).toEqual(400);
    });

    it("should list the months", async () => {
      const { status, body } = await json("/api/v1/timings/months");

      expect(status).toEqual(200);
      expect(body.result).toEqual([{ year: 2026, month: { number: 12, name: { ar: "دجنبر", en: "December", es: "Diciembre", fr: "Décembre" } } }]);
    });

    it("should list the cities", async () => {
      expect((await json("/api/v1/timings/cities")).body.result).toEqual([
        expect.objectContaining({ id: 1, name: "الرباط" }),
        {
          id: 14,
          name: "طنجة",
          names: { ar: "طنجة", en: "Tangier", es: "Tánger", fr: "Tanger" },
          coordinates: { latitude: expect.closeTo(35.77, 1), longitude: expect.closeTo(-5.8, 1) },
        },
        expect.objectContaining({ id: 94, name: "تاهلة" }),
      ]);
    });

    it("should search and sort the cities", async () => {
      const search = await json("/api/v1/timings/cities?q=tah");
      const near = await json("/api/v1/timings/cities?near=34,-4.5");

      expect(search.body.result.map((city: { id: number }) => city.id)).toEqual([94]);
      expect(near.body.result.map((city: { id: number }) => city.id)).toEqual([94, 1, 14]);
      expect(near.body.result[0].distance).toBeCloseTo(9, 0);
    });

    it("should read positions however precise they are", async () => {
      for (const near of ["34,-4", "34.0531,-16", "-34.05, -16.9983", "0,180"]) {
        expect((await json(`/api/v1/timings/cities?near=${near}`)).status).toEqual(200);
      }
    });

    it("should reject positions that are not valid", async () => {
      for (const near of ["rabat", "34", "91,0", "0,181", "34,-4.5,1", ""]) {
        expect((await json(`/api/v1/timings/cities?near=${near}`)).status).toEqual(400);
      }

      expect((await json("/api/v1/timings/cities?near=34,1&near=35,1")).status).toEqual(400);
      expect((await json(`/api/v1/timings/cities?q=${"a".repeat(61)}`)).status).toEqual(400);
    });

    it("should get the next prayer", async () => {
      const { status, body } = await json("/api/v1/timings/next?city=94");

      expect(status).toEqual(200);
      expect(body.result).toMatchObject({ prayer: "dhuhr", time: "12:23", secondsLeft: 6780, city: { id: 94 } });
    });

    it("should report what does not exist or is not published", async () => {
      expect((await json("/api/v1/timings?city=999")).body.error.message).toEqual("City 999 does not exist");
      expect((await json("/api/v1/timings?date=2027-02-01")).status).toEqual(404);
      expect((await json("/api/v1/timings/month?year=2027&month=2")).status).toEqual(404);
    });

    it("should reject queries that are not valid", async () => {
      expect((await json("/api/v1/timings?city=rabat")).status).toEqual(400);
      expect((await json("/api/v1/timings/month?month=13")).status).toEqual(400);
    });
  });

  describe("qibla", () => {
    it("should get the direction from a position", async () => {
      const { status, body } = await json("/api/v1/qibla?lat=51.5074&lng=-0.1278");

      expect(status).toEqual(200);
      expect(body.result).toEqual({
        city: null,
        coordinates: { latitude: 51.5074, longitude: -0.1278 },
        direction: expect.closeTo(118.99, 1),
        distance: expect.closeTo(4794, -1),
      });
    });

    it("should get the direction from a city", async () => {
      const { body } = await json("/api/v1/qibla?city=14");

      expect(body.result.city.names.en).toEqual("Tangier");
      expect(body.result.direction).toBeGreaterThan(90);
      expect(body.result.direction).toBeLessThan(100);
    });

    it("should reject what is missing or not valid", async () => {
      for (const query of ["", "?lat=34", "?lng=-6", "?lat=91&lng=0", "?lat=north&lng=0", "?lat=&lng=", "?city=rabat", "?city="]) {
        expect((await json(`/api/v1/qibla${query}`)).status).toEqual(400);
      }

      expect((await json("/api/v1/qibla?city=999")).status).toEqual(404);
    });
  });

  describe("calendar feeds", () => {
    it("should send a calendar rather than a wrapped response", async () => {
      const { status, headers, type, body } = await request("/api/v1/ical/timings.ics?city=14&lang=en");

      expect(status).toEqual(200);
      expect(type).toEqual("text/calendar; charset=utf-8");
      expect(headers.get("cache-control")).toEqual("public, max-age=3600");
      expect(headers.get("content-disposition")).toEqual("inline; filename=\"prayer-times.ics\"");
      expect(new ICAL.Component(ICAL.parse(body)).getAllSubcomponents("vevent").length).toEqual(31 * 5);
    });

    it("should not send a calendar that has not changed again", async () => {
      for (const path of ["/api/v1/ical/timings.ics?city=14", "/api/v1/ical/events.ics", "/api/v1/ical/fasting.ics"]) {
        const etag = (await request(path)).headers.get("etag") ?? "";

        expect(etag).not.toEqual("");

        // Without a cache control of its own, fetch asks for a fresh response.
        expect((await request(path, { "If-None-Match": etag, "Cache-Control": "max-age=0" })).status).toEqual(304);
      }
    });

    it("should wrap failures, without caching them", async () => {
      const { status, headers, type, body } = await request("/api/v1/ical/timings.ics?city=999");

      expect(status).toEqual(404);
      expect(type).toContain("application/json");
      expect(headers.get("cache-control")).toEqual("no-store");
      expect(headers.get("content-disposition")).toBeNull();
      expect(JSON.parse(body).error.message).toEqual("City 999 does not exist");
    });

    it("should reject options that are not valid", async () => {
      for (const query of ["lang=de", "alarm=", "alarm=1&alarm=2", "alarm=61", "alarm=-1", "alarm=soon", "sunrise=maybe", "city=rabat", "prayers=", "prayers=sunrise", "prayers=fajr:61", "prayers=fajr,", "prayers=fajr:", "prayers=fajr&prayers=asr"]) {
        expect((await json(`/api/v1/ical/timings.ics?${query}`)).status).toEqual(400);
      }

      expect((await json("/api/v1/ical/events.ics?lang=de")).status).toEqual(400);
      expect((await json("/api/v1/ical/fasting.ics?lang=de")).status).toEqual(400);
    });

    it("should follow the options", async () => {
      const { body } = await request("/api/v1/ical/timings.ics?city=14&lang=fr&alarm=10&sunrise=true");
      const events = new ICAL.Component(ICAL.parse(body)).getAllSubcomponents("vevent");

      expect(events.length).toEqual(31 * 6);
      expect(events.filter(event => event.getFirstSubcomponent("valarm")).length).toEqual(31 * 5);
      expect((await request("/api/v1/ical/timings.ics?sunrise=false")).body).not.toContain("الشروق");

      const some = await request("/api/v1/ical/timings.ics?prayers=fajr:30,maghrib");

      expect(some.body.split("BEGIN:VEVENT").length - 1).toEqual(31 * 2);
      expect(some.body.split("TRIGGER:-PT30M").length - 1).toEqual(31);
    });
  });

  describe("health", () => {
    it("should report the state of the API, unwrapped", async () => {
      await json("/api/v1/timings");

      const { status, body } = await json("/healthz");

      expect(status).toEqual(200);
      expect(body).toEqual({
        status: "ok",
        release: "dev",
        redis: true,
        history: true,
        habous: { loadedAt: new Date(NOW).toISOString(), stale: false },
      });
    });

    it("should stay up without Redis", async () => {
      cache.up = false;

      const { status, body } = await json("/healthz");

      cache.up = true;

      expect(status).toEqual(200);
      expect(body).toMatchObject({ status: "degraded", redis: false });
    });
  });

  describe("headers", () => {
    it("should be open to every website", async () => {
      const { headers } = await request("/api/v1", { Origin: "https://example.com" });

      expect(headers.get("access-control-allow-origin")).toEqual("*");
      expect(headers.get("cross-origin-resource-policy")).toEqual("cross-origin");
    });

    it("should tell websites once a day that they can only read", async () => {
      const { headers } = await fetch(`${url}/api/v1`, { method: "OPTIONS" });

      expect(headers.get("access-control-allow-methods")).toEqual("GET,HEAD");
      expect(headers.get("access-control-max-age")).toEqual("86400");
    });

    it("should be compressed", async () => {
      expect((await request("/api/v1/timings/month")).headers.get("content-encoding")).toEqual("gzip");
    });

    it("should be hardened", async () => {
      const { headers } = await request("/api/v1");

      expect(headers.get("x-powered-by")).toBeNull();
      expect(headers.get("x-content-type-options")).toEqual("nosniff");
      expect(headers.get("content-security-policy")).toEqual("default-src 'none';frame-ancestors 'none'");
    });

    it("should only let the documentation run what it needs", async () => {
      const { headers } = await request("/api/docs");
      const policy = headers.get("content-security-policy") ?? "";

      expect(policy).toMatch(/script-src 'sha256-[^']+' https:\/\/cdn\.jsdelivr\.net\/npm\/@scalar\/api-reference@/);
      expect(policy).not.toMatch(/script-src[^;]*unsafe/);
    });

    it("should tell how long responses can be reused", async () => {
      expect((await request("/api/docs")).headers.get("cache-control")).toEqual("public, max-age=3600");
      expect((await request("/api/docs/openapi.json")).headers.get("cache-control")).toEqual("public, max-age=3600");
      expect((await request("/api/v1/timings/cities")).headers.get("cache-control")).toEqual("public, max-age=3600");
      expect((await request("/api/v1/timings/month")).headers.get("cache-control")).toEqual("public, max-age=60");
      expect((await request("/api/v1/timings/next")).headers.get("cache-control")).toEqual("no-store");
      expect((await request("/api/v1/timings?city=999")).headers.get("cache-control")).toEqual("no-store");
    });
  });

  describe("documentation", () => {
    it("should serve the OpenAPI document as is", async () => {
      const { status, body } = await json("/api/docs/openapi.json");

      expect(status).toEqual(200);
      expect(body.openapi).toMatch(/^3\./);
      expect(body.info.title).toEqual("The Second Pillar");
      expect(Object.keys(body.paths)).toEqual([
        "/api/v1",
        "/api/v1/date",
        "/api/v1/date/convert",
        "/api/v1/date/events",
        "/api/v1/calendar",
        "/api/v1/calendar/{year}",
        "/api/v1/calendar/{year}/{month}",
        "/api/v1/timings",
        "/api/v1/timings/next",
        "/api/v1/timings/month",
        "/api/v1/timings/range",
        "/api/v1/timings/range.csv",
        "/api/v1/timings/months",
        "/api/v1/timings/cities",
        "/api/v1/ical/timings.ics",
        "/api/v1/ical/events.ics",
        "/api/v1/ical/fasting.ics",
        "/api/v1/qibla",
        "/healthz",
      ]);
    });

    it("should introduce the API", async () => {
      const { body: { info, externalDocs, tags, paths } } = await json("/api/docs/openapi.json");
      const used = Object.values<{ get: { tags: string[] } }>(paths).flatMap(path => path.get.tags);

      expect(info.description.split("\n\n")).toEqual(Array.from({ length: 4 }, () => expect.stringMatching(/\.$/)));
      expect(info.license).toEqual({ name: "MIT", url: "https://opensource.org/license/mit" });
      expect(externalDocs).toEqual({ description: "GitHub", url: "https://github.com/eoussama/2ndPillar" });

      // Every part of the API is described, whatever is described is there.
      expect(tags).toEqual([...new Set(used)].map(name => ({ name, description: expect.stringMatching(/\.$/) })));
    });

    it("should document the response wrapper", async () => {
      const { body } = await json("/api/docs/openapi.json");
      const success = body.paths["/api/v1/date"].get.responses["200"].content["application/json"].schema;
      const failure = body.paths["/api/v1/date"].get.responses["400"].content["application/json"].schema;

      expect(Object.keys(success.properties)).toEqual(["success", "error", "result"]);
      expect(success.properties.result).toEqual({ $ref: "#/components/schemas/Tarikh" });
      expect(failure).toEqual({ $ref: "#/components/schemas/Failure" });
      expect(Object.keys(body.components.schemas)).toEqual(expect.arrayContaining(["Tarikh", "CalendarMonth", "TimingTable", "Error"]));
    });

    it("should serve the Scalar API reference", async () => {
      const { status, type, body } = await request("/api/docs");

      expect(status).toEqual(200);
      expect(type).toContain("text/html");
      expect(body).toContain("<title>The Second Pillar — API reference</title>");
      expect(body).toMatch(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@scalar\/api-reference@\d+\.\d+\.\d+\/[^"]+" integrity="sha384-[^"]+" crossorigin="anonymous">/);
      expect(body).toContain("Scalar.createApiReference('#app', {\"url\":\"/api/docs/openapi.json\"");
    });
  });
});

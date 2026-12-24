import { Buffer } from "node:buffer";
import { formatDate, fromEpochDay, getToday, MS_PER_DAY, SECONDS_PER_DAY } from "@2ndpillar/core";
import { describeBuild, useApi } from "../support/api";
import { get, getError, readEvents, request, visited } from "../support/client";



const RABAT = { id: 1, names: { ar: "الرباط", en: "Rabat", es: "Rabat", fr: "Rabat" } };
const TANGIER = { id: 14, names: { ar: "طنجة", en: "Tangier", es: "Tánger", fr: "Tanger" } };
const PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

const today = fromEpochDay(getToday());

useApi();

describe("index", () => {
  it("should introduce the API", async () => {
    expect(await get("")).toMatchObject({ name: "The Second Pillar", version: "1", home: "https://github.com/eoussama/2ndPillar" });
  });
});

describe("health", () => {
  it("should tell the state of what the API relies on", async () => {
    const response = await request("/healthz");

    expect(response.headers.get("cache-control")).toEqual("no-store");
    expect(await response.json()).toMatchObject({ redis: true, history: true });
  });
});

describe("dates", () => {
  it("should tell the current date in both calendars", async () => {
    const date = await get("/date");

    expect(date.gregorian.date).toEqual(formatDate(today));
    expect(date.timestamp).toEqual(getToday() * SECONDS_PER_DAY);
    expect(date.hijri.day.weekDay).toEqual(date.gregorian.day.weekDay);
  });

  it("should tell a date in both calendars", async () => {
    // The date that was announced, which is not the one that is calculated.
    expect(await get("/date?date=2026-10-13")).toMatchObject({
      estimated: false,
      hijri: { date: "1448-05-01", month: { number: 5, name: { ar: "جمادى الأولى" } }, day: { name: { fr: "Mardi" } } },
      gregorian: { date: "2026-10-13", month: { name: { ar: "أكتوبر", en: "October" } } },
    });
  });

  it("should convert a date there and back", async () => {
    const { hijri } = await get("/date/convert?date=2024-07-07");
    const { gregorian } = await get(`/date/convert?date=${hijri.date}&from=hijri`);

    expect(hijri.date).toEqual("1446-01-01");
    expect(gregorian.date).toEqual("2024-07-07");
  });

  it("should list the notable dates of a year", async () => {
    const events = await get("/date/events?year=1446");
    const timestamps: number[] = events.map(({ date }: { date: { timestamp: number } }) => date.timestamp);

    expect(events[0]).toMatchObject({ id: "new-year", date: { hijri: { date: "1446-01-01" } } });
    expect(timestamps).toEqual(timestamps.toSorted((a, b) => a - b));
    expect(events.every(({ daysLeft }: { daysLeft: number }) => daysLeft < 0)).toBe(true);
  });

  it("should refuse dates that do not exist", async () => {
    expect(await getError("/date?date=2026-02-30")).toMatchObject({ status: 400 });
    expect(await getError("/date?date=tomorrow")).toMatchObject({ details: ["date must be formatted as YYYY-MM-DD"] });
    expect(await getError("/date/convert")).toMatchObject({ status: 400 });
    expect(await getError("/date/events?year=soon")).toMatchObject({ status: 400 });
  });
});

describe("calendar", () => {
  it("should show the current month", async () => {
    const [month, date] = [await get("/calendar"), await get("/date")];

    expect(month.year).toEqual(date.hijri.year);
    expect(month.month).toEqual(date.hijri.month);
    expect(month.days[date.hijri.day.monthDay - 1]).toEqual(date);
  });

  it("should show a year, a month after the other", async () => {
    const { months, length } = await get("/calendar/1448");

    expect(months).toHaveLength(12);
    expect(months.reduce((total: number, month: { length: number }) => total + month.length, 0)).toEqual(length);

    for (const [index, month] of months.slice(1).entries()) {
      expect(Date.parse(month.start) - Date.parse(months[index].end)).toEqual(MS_PER_DAY);
    }
  });

  it("should show a month, a day after the other", async () => {
    const month = await get("/calendar/1448/4");

    expect(month).toMatchObject({ start: "2026-09-13", end: "2026-10-12", length: 30, estimated: false });
    expect(month.days.map(({ hijri }: { hijri: { day: { monthDay: number } } }) => hijri.day.monthDay)).toEqual(Array.from({ length: 30 }, (_, index) => index + 1));
  });

  it("should refuse months that do not exist", async () => {
    expect(await getError("/calendar/1448/13")).toMatchObject({ status: 400 });
    expect(await getError("/calendar/0")).toMatchObject({ status: 400 });
  });
});

describe("prayer times", () => {
  it("should tell the times of the day, in Rabat unless told otherwise", async () => {
    const day = await get("/timings");

    expect(day.city).toMatchObject(RABAT);
    expect(day.date.gregorian.date).toEqual(formatDate(today));
    expect(Object.keys(day.prayers)).toEqual(PRAYERS);
    expect(await get("/timings?city=1")).toEqual(day);
    expect((await get("/timings?city=14")).city).toMatchObject(TANGIER);
  });

  it("should tell the times that were published", async () => {
    // The first month the API comes with, as it was published.
    expect(await get("/timings?city=1&date=2026-10-01")).toMatchObject({ city: { names: { en: "Rabat" } }, timezone: "GMT" });
    expect((await get("/timings/month?year=2026&month=10")).days).toHaveLength(31);
  });

  it("should tell the next prayer", async () => {
    const next = await get("/timings/next?city=1");

    expect(PRAYERS).toContain(next.prayer);
    expect(next.secondsLeft).toBeGreaterThanOrEqual(0);
    expect(next.secondsLeft).toBeLessThan(SECONDS_PER_DAY);
    expect(new Date(next.timestamp * 1_000).toISOString()).toContain(`${next.date.gregorian.date}T${next.time}`);
  });

  it("should show the times of the month", async () => {
    const [table, day] = [await get("/timings/month"), await get("/timings")];

    expect(table).toMatchObject({ year: today.year, month: { number: today.month }, city: day.city });
    expect(table.days[today.day - 1]).toEqual({ date: day.date, sunrise: day.sunrise, prayers: day.prayers });
  });

  it("should show the times of several days", async () => {
    const { days, ...range } = await get("/timings/range?city=1&from=2026-10-30&to=2026-11-02");

    expect(range).toMatchObject({ city: { names: { en: "Rabat" } }, from: "2026-10-30", to: "2026-11-02" });
    expect(days).toHaveLength(4);
    expect(days[2]).toEqual({ timezone: "GMT", ...(await get("/timings/month?city=1&year=2026&month=11")).days[0] });

    const file = await request("/api/v1/timings/range.csv?city=1&from=2026-10-30&to=2026-11-02&lang=en");
    const [header, first, ...lines] = (await file.text()).trim().split("\r\n");

    expect(file.headers.get("content-type")).toEqual("text/csv; charset=utf-8");
    expect(header).toEqual("Date,Day,Hijri date,Fajr,Sunrise,Dhuhr,Asr,Maghrib,Isha,Time zone");
    expect(first.split(",")).toEqual(["2026-10-30", "Friday", days[0].date.hijri.date, days[0].prayers.fajr, days[0].sunrise, ...PRAYERS.slice(1).map(id => days[0].prayers[id]), "GMT"]);
    expect(lines).toHaveLength(3);
  });

  it("should list the months there are", async () => {
    const months = await get("/timings/months");

    expect(months[0]).toMatchObject({ year: 2026, month: { number: 10 } });
    expect(months.length).toBeGreaterThanOrEqual(3);
  });

  it("should find a city by its name, in any language", async () => {
    expect(await get("/timings/cities?q=TANG")).toEqual([expect.objectContaining(TANGIER)]);
    expect(await get(`/timings/cities?q=${encodeURIComponent("طنجة")}`)).toEqual([expect.objectContaining(TANGIER)]);
    expect(await get("/timings/cities?q=atlantis")).toEqual([]);
  });

  it("should find the city that is the nearest", async () => {
    const cities = await get("/timings/cities?near=35.77,-5.8");

    expect(cities[0]).toMatchObject(TANGIER);
    expect(cities[0].distance).toBeLessThan(cities[1].distance);
  });

  it("should refuse what there is no time for", async () => {
    expect(await getError("/timings?city=99999")).toMatchObject({ status: 404 });
    expect(await getError("/timings?date=1999-01-01")).toMatchObject({ status: 404 });
    expect(await getError("/timings/month?month=13")).toMatchObject({ status: 400 });
    expect(await getError("/timings/range?from=1999-01-01")).toMatchObject({ status: 404 });
    expect(await getError("/timings/range.csv?from=2026-10-01&to=2027-10-01")).toMatchObject({ status: 400 });
    expect(await getError("/timings/cities?near=here")).toMatchObject({ details: ["near must be a latitude and a longitude separated by a comma"] });
  });
});

describe("qibla", () => {
  it("should tell the direction of the Kaaba from a city or a position", async () => {
    expect(await get("/qibla?city=14")).toMatchObject({ city: TANGIER, direction: 97.21, distance: 4_684 });
    expect(await get("/qibla?lat=35.7673&lng=-5.7998")).toMatchObject({ city: null, direction: 97.21, distance: 4_684 });
  });

  it("should refuse to guess the position", async () => {
    expect(await getError("/qibla")).toMatchObject({ status: 400 });
    expect(await getError("/qibla?lat=91&lng=0")).toMatchObject({ status: 400 });
  });
});

describe("calendar feeds", () => {
  it("should publish the prayer times", async () => {
    const response = await request("/api/v1/ical/timings.ics?city=14&lang=en&alarm=10&sunrise=true");
    const content = await response.text();
    const events = readEvents(content);
    const { days } = await get("/timings/month?city=14");

    expect(response.headers.get("content-type")).toEqual("text/calendar; charset=utf-8");
    expect(content).toMatch(/^BEGIN:VCALENDAR\r\n[\s\S]+END:VCALENDAR\s*$/);
    expect(content.split("\r\n").every(line => Buffer.byteLength(line) <= 75)).toBe(true);
    expect(events.length).toBeGreaterThanOrEqual(days.length * 6);
    expect(new Set(events.map(({ UID }) => UID)).size).toEqual(events.length);

    // Every prayer of the first day, when it was published to be.
    const [{ date, sunrise, prayers }] = days;
    const times = [prayers.fajr, sunrise, prayers.dhuhr, prayers.asr, prayers.maghrib, prayers.isha];

    expect(events.slice(0, 6).map(({ DTSTART }) => DTSTART)).toEqual(
      times.map(time => `${date.gregorian.date.replaceAll("-", "")}T${time.replace(":", "")}00Z`),
    );
    expect(events[0].TRIGGER).toEqual("-PT10M");
  });

  it("should publish some of the prayers", async () => {
    const events = readEvents(await (await request("/api/v1/ical/timings.ics?lang=en&prayers=fajr:30,maghrib")).text());

    expect(events.slice(0, 4).map(({ SUMMARY, TRIGGER }) => `${SUMMARY} ${TRIGGER}`)).toEqual(["Fajr -PT30M", "Maghrib undefined", "Fajr -PT30M", "Maghrib undefined"]);
  });

  it("should publish the notable dates", async () => {
    const response = await request("/api/v1/ical/events.ics?lang=fr");
    const events = readEvents(await response.text());

    expect(response.headers.get("content-type")).toEqual("text/calendar; charset=utf-8");
    expect(events.map(({ SUMMARY }) => SUMMARY)).toEqual(expect.arrayContaining([expect.stringContaining("Ramadan")]));
    expect(events.every(event => "DTSTART;VALUE=DATE" in event)).toBe(true);
  });

  it("should publish the days to fast", async () => {
    const response = await request("/api/v1/ical/fasting.ics?lang=en");
    const events = readEvents(await response.text());

    expect(response.headers.get("content-type")).toEqual("text/calendar; charset=utf-8");
    expect(new Set(events.map(({ SUMMARY }) => SUMMARY))).toEqual(new Set(["Fast of Ashura", "Fast of the Day of Arafah", "Fast of the white days", "Monday fast", "Thursday fast"]));
    expect(events.every(event => "DTSTART;VALUE=DATE" in event)).toBe(true);
  });

  it("should refuse what it cannot publish", async () => {
    expect(await getError("/ical/timings.ics?alarm=61")).toMatchObject({ status: 400 });
    expect(await getError("/ical/timings.ics?prayers=witr")).toMatchObject({ status: 400 });
    expect(await getError("/ical/timings.ics?city=99999")).toMatchObject({ status: 404 });
    expect(await getError("/ical/events.ics?lang=tlh")).toMatchObject({ status: 400 });
  });
});

// The months the API comes with end some day, what follows needs the current one.
describeBuild("prayer times of the ministry", () => {
  it("should be served as they are published", async () => {
    const day = String(today.day).padStart(2, "0");

    expect(await get("/timings?city=94")).toMatchObject({
      city: { id: 94, name: "تاهلة", names: { en: "Tahla" } },
      sunrise: `07:${day}`,
      prayers: { fajr: `06:${day}`, dhuhr: `12:${day}`, asr: `15:${day}`, maghrib: `17:${day}`, isha: `19:${day}` },
    });
    expect((await get("/timings/cities")).map(({ id }: { id: number }) => id).toSorted((a: number, b: number) => a - b)).toEqual([1, 14, 58, 94]);
  });

  it("should be up to date", async () => {
    const response = await request("/healthz");

    expect(await response.json()).toMatchObject({ status: "ok", habous: { loadedAt: expect.any(String), stale: false } });
  });
});

describe("documentation", () => {
  it("should be served along with the API", async () => {
    const response = await request("/api/docs");

    expect(response.headers.get("content-type")).toContain("text/html");
    expect(await response.text()).toContain("openapi.json");
  });

  it("should not have a route these tests forget about", async () => {
    const { info, paths } = JSON.parse(await (await request("/api/docs/openapi.json")).text());
    const forgotten = Object.keys(paths).filter((path) => {
      const pattern = new RegExp(`^${path.replaceAll(/\{\w+\}/g, "[^/]+")}$`);

      return ![...visited].some(visitedPath => pattern.test(visitedPath));
    });

    expect(info.title).toEqual("The Second Pillar");
    expect(Object.keys(paths).length).toBeGreaterThan(0);
    expect(forgotten).toEqual([]);
  });
});

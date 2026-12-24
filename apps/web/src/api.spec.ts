import { Calendar } from "@2ndpillar/core";
import { api, RequestError } from "./api";
import { FakeApi } from "./testing";



describe("api", () => {
  const respond = (response: () => Response) => vi.stubGlobal("fetch", async () => response());

  it("should request the routes of the API", async () => {
    const { requests } = new FakeApi().install();

    await api.cities();
    await api.today(14);
    await api.next(14);
    await api.month(14);
    await api.month(14, { year: 2026, month: 11 });
    await api.months(14);
    await api.events();
    await api.events(1449);
    await api.convert("1448-07-13", Calendar.Hijri);
    await api.qibla(14);

    expect(requests).toEqual([
      "timings/cities",
      "timings?city=14",
      "timings/next?city=14",
      "timings/month?city=14",
      "timings/month?city=14&year=2026&month=11",
      "timings/months",
      "date/events",
      "date/events?year=1449",
      "date/convert?date=1448-07-13&from=hijri",
      "qibla?city=14",
    ]);
  });

  it("should send them to the API, and not wait for it forever", async () => {
    const fetch = vi.fn(async () => Response.json({ success: true, error: null, result: [] }));

    vi.stubGlobal("fetch", fetch);
    expect(await api.months(14)).toEqual([]);
    expect(fetch).toHaveBeenCalledWith(new URL("https://2ndpillar.example.com/api/v1/timings/months"), { signal: expect.any(AbortSignal) });
  });

  it("should tell why the API refused a request", async () => {
    respond(() => Response.json({ success: false, error: { status: 404, message: "City 0 does not exist" }, result: null }, { status: 404 }));

    const error = await api.today(0).catch(error => error);

    expect(error).toBeInstanceOf(RequestError);
    expect(error).toMatchObject({ name: "RequestError", status: 404, message: "City 0 does not exist" });
  });

  it("should not take an empty response for a result", async () => {
    respond(() => Response.json({ success: true, error: null, result: null }));

    await expect(api.today(14)).rejects.toMatchObject({ name: "RequestError", status: 200, message: "The response is empty" });
  });

  it("should tell what is not even from the API", async () => {
    respond(() => new Response("<h1>Bad Gateway</h1>", { status: 502 }));

    await expect(api.today(14)).rejects.toMatchObject({ name: "RequestError", status: 502, message: expect.stringContaining("SyntaxError") });
  });

  describe("without a connection", () => {
    let fake: FakeApi;

    beforeEach(async () => {
      fake = new FakeApi().install();
      await Promise.all([api.month(14), api.months(14), api.events(), api.qibla(14)]);
    });

    const cut = (status = 0) => ["timings/month", "timings/months", "date/events", "qibla", "timings/cities"].forEach(path => fake.refuse(path, status));

    it.each([0, 429, 502])("should go by what was loaded earlier (%d)", async (status) => {
      cut(status);

      expect(await api.month(14)).toMatchObject({ year: 2026, month: { number: 12 }, city: { id: 14 } });
      expect(await api.month(14, { year: 2026, month: 12 })).toMatchObject({ year: 2026, month: { number: 12 } });
      expect(await api.months(14)).toMatchObject([{ year: 2026, month: { number: 12 } }]);
      expect(await api.events()).toHaveLength((await api.events(1448)).length);
      expect(await api.qibla(14)).toMatchObject({ city: { id: 14 } });
    });

    it("should tell what was never loaded", async () => {
      cut();

      await expect(api.month(1)).rejects.toMatchObject({ status: 0 });
      await expect(api.months(1)).rejects.toMatchObject({ status: 0 });
      await expect(api.month(14, { year: 2026, month: 11 })).rejects.toMatchObject({ status: 0 });
      await expect(api.events(1449)).rejects.toMatchObject({ status: 0 });
      await expect(api.qibla(1)).rejects.toMatchObject({ status: 0 });
      await expect(api.cities()).rejects.toMatchObject({ status: 0 });
    });

    it.each([400, 404])("should not make up for what the API refuses (%d)", async (status) => {
      cut(status);

      await expect(api.month(14)).rejects.toMatchObject({ status });
      await expect(api.qibla(14)).rejects.toMatchObject({ status });
    });
  });

  it("should tell that the API could not be reached", async () => {
    new FakeApi().install().refuse("timings");

    await expect(api.today(14)).rejects.toMatchObject({ name: "RequestError", status: 0, message: "TypeError: Failed to fetch" });
  });
});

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
    await api.months();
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
    expect(await api.months()).toEqual([]);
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

  it("should tell that the API could not be reached", async () => {
    new FakeApi().install().refuse("timings");

    await expect(api.today(14)).rejects.toMatchObject({ name: "RequestError", status: 0, message: "TypeError: Failed to fetch" });
  });
});

import { toMonthIndex } from "@2ndpillar/core";
import { createSignal } from "solid-js";
import { api as client } from "../api";
import { recallTable } from "../kept";
import { at, FakeApi, goTo, own, settle } from "../testing";
import { createAhead, createStock } from "./ahead";
import { startClock } from "./clock";
import { createToday } from "./today";



describe("ahead", () => {
  let api: FakeApi;

  const january = toMonthIndex(2027, 1);
  const asked = () => api.requests.filter(request => request.startsWith("timings/month?"));

  beforeEach(() => {
    api = new FakeApi().install();

    return startClock();
  });

  const start = async () => {
    const [city, setCity] = createSignal(14);

    own(() => createAhead(city, createToday(city)));
    await settle();

    return setCity;
  };

  it("should load the following month once it is published", async () => {
    await start();
    expect(asked()).toEqual([]);

    api.months.push([2027, 1]);
    await goTo(at(10, 0, 1));
    expect(asked()).toEqual(["timings/month?city=14&year=2027&month=1"]);
    expect(recallTable(14, january)).toBeDefined();
  });

  it("should do so for each city", async () => {
    api.months.push([2027, 1]);

    const setCity = await start();

    setCity(1);
    await settle();
    expect(recallTable(1, january)).toBeDefined();
  });

  it.each([createAhead, createStock])("should not try to without a connection", async (create) => {
    await client.month(14);
    api.months.push([2027, 1]);
    own(() => create(() => 14, createToday(() => 14)));
    await settle();
    ["timings", "timings/next"].forEach(path => api.refuse(path));

    const { length } = api.requests;

    // The times of the day come from the device.
    await goTo(at(9, 0, 1));
    expect(api.requests.slice(length)).toEqual(["timings?city=14", "timings/next?city=14"]);
  });

  it("should load the current one as well for what only shows the day, every day", async () => {
    const [december, following] = ["timings/month?city=14&year=2026&month=12", "timings/month?city=14&year=2027&month=1"];

    api.months.push([2027, 1]);
    own(() => createStock(() => 14, createToday(() => 14)));
    await settle();
    expect(asked().sort()).toEqual([december, following]);

    await goTo(at(9, 0, 1));
    expect(asked().sort()).toEqual([december, december, following, following]);
  });
});

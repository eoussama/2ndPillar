import { toMonthIndex } from "@2ndpillar/core";
import { createSignal } from "solid-js";
import { recallTable } from "../kept";
import { at, FakeApi, goTo, own, settle } from "../testing";
import { createAhead } from "./ahead";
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

  it("should not try to without a connection", async () => {
    api.months.push([2027, 1]);
    await start();
    ["timings", "timings/next"].forEach(path => api.refuse(path));

    const { length } = api.requests;

    await goTo(at(12, 30));
    expect(api.requests.slice(length)).toEqual(["timings?city=14", "timings/next?city=14"]);
  });
});

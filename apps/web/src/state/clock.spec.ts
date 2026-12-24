import { flush } from "solid-js";
import { NOW } from "../testing";
import { now, startClock } from "./clock";



describe("clock", () => {
  let stop: () => void;

  const wait = (milliseconds: number) => {
    vi.advanceTimersByTime(milliseconds);
    flush();
  };

  afterEach(() => stop());

  it("should follow the seconds, from when they begin", () => {
    vi.setSystemTime(NOW + 300);
    stop = startClock();
    flush();
    expect(now()).toEqual(NOW + 300);

    wait(699);
    expect(now()).toEqual(NOW + 300);

    wait(1);
    expect(now()).toEqual(NOW + 1_000);

    wait(1_000);
    expect(now()).toEqual(NOW + 2_000);
  });

  it("should catch up as soon as the page is shown again", () => {
    stop = startClock();
    vi.setSystemTime(NOW + 3_600_500);
    document.dispatchEvent(new Event("visibilitychange"));
    flush();
    expect(now()).toEqual(NOW + 3_600_500);

    // Just once every second still.
    expect(vi.getTimerCount()).toEqual(1);
    wait(500);
    expect(now()).toEqual(NOW + 3_601_000);
  });

  it("should stop", () => {
    startClock()();
    stop = () => {};
    flush();

    vi.setSystemTime(NOW + 5_000);
    document.dispatchEvent(new Event("visibilitychange"));
    flush();

    expect(now()).toEqual(NOW);
    expect(vi.getTimerCount()).toEqual(0);
  });
});

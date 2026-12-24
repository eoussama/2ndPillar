import { goTo, NOW, settle } from "../testing";
import { now, startClock } from "./clock";



describe("clock", () => {
  let stop: () => void;

  afterEach(() => stop());

  it("should follow the seconds, from when they begin", async () => {
    vi.setSystemTime(NOW + 300);
    stop = startClock();
    await settle();
    expect(now()).toEqual(NOW + 300);

    await settle(699);
    expect(now()).toEqual(NOW + 300);

    await settle(1);
    expect(now()).toEqual(NOW + 1_000);

    await settle(1_000);
    expect(now()).toEqual(NOW + 2_000);
  });

  it("should catch up as soon as the page is shown again", async () => {
    stop = startClock();
    await goTo(NOW + 3_600_500);
    expect(now()).toEqual(NOW + 3_600_500);

    // Just once every second still.
    expect(vi.getTimerCount()).toEqual(1);
    await settle(500);
    expect(now()).toEqual(NOW + 3_601_000);
  });

  it("should stop", async () => {
    startClock()();
    stop = () => {};
    await settle();
    await goTo(NOW + 5_000);

    expect(now()).toEqual(NOW);
    expect(vi.getTimerCount()).toEqual(0);
  });
});

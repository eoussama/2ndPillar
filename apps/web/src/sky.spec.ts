import { findSpot, getHeight, toHours } from "./sky";



describe("sky", () => {
  const sunrise = 7.5;
  const sunset = 17.5;
  const at = (hour: number) => getHeight(hour, sunrise, sunset);

  it("should turn times into hours", () => {
    expect(toHours("00:00")).toEqual(0);
    expect(toHours("17:30")).toEqual(17.5);
  });

  it("should cross the horizon at sunrise and at sunset", () => {
    expect(at(sunrise)).toBeCloseTo(0);
    expect(at(sunset)).toBeCloseTo(0);
    expect(at(12.5)).toBeCloseTo(1);
  });

  it("should stay below the horizon at night", () => {
    for (const hour of [0, 3, 6, 7.4, 17.6, 20, 23.9]) {
      expect(at(hour)).toBeLessThan(0);
      expect(at(hour)).toBeGreaterThan(-1);
    }
  });

  it("should not jump, not even at midnight", () => {
    for (let hour = 0; hour < 24; hour += 0.05) {
      expect(Math.abs(at((hour + 0.05) % 24) - at(hour))).toBeLessThan(0.03);
    }
  });

  describe("the time next to the sun", () => {
    const label = { left: 500, top: 200, width: 100, height: 30 };

    it("should be under the sun by day and above it at night", () => {
      expect(findSpot(label, [], 1_000, true)).toEqual({ x: -50, y: 26 });
      expect(findSpot(label, [], 1_000, false)).toEqual({ x: -50, y: -56 });
    });

    it("should stay on the page", () => {
      expect(findSpot({ ...label, left: 5 }, [], 1_000, true)).toEqual({ x: -5, y: 26 });
      expect(findSpot({ ...label, left: 960 }, [], 1_000, true)).toEqual({ x: -60, y: 26 });
    });

    it("should move over for what is already there", () => {
      const onTheRight = { left: 540, top: 235, width: 60, height: 20 };

      expect(findSpot(label, [onTheRight], 1_000, true)).toEqual({ x: -67, y: 26 });
      expect(findSpot(label, [{ ...onTheRight, left: 400, width: 300 }], 1_000, true)).toEqual({ x: -50, y: -56 });
    });

    it("should go next to the sun when there is no room above nor below", () => {
      const line = { left: 300, top: 155, width: 400, height: 5 };

      expect(findSpot(label, [line, { ...line, top: 240 }], 1_000, true)).toEqual({ x: 26, y: -15 });
    });

    it("should go farther when there is no room that close", () => {
      const line = { left: 300, top: 180, width: 400, height: 60 };

      expect(findSpot(label, [line], 1_000, false)).toEqual({ x: -50, y: -56 });
      expect(findSpot(label, [{ ...line, top: 150, height: 90 }], 1_000, false)).toEqual({ x: -50, y: 50 });
    });

    it("should cover as little as possible when there is no room at all", () => {
      const everywhere = { left: 0, top: 0, width: 1_000, height: 400 };

      expect(findSpot(label, [everywhere, { ...everywhere, left: 500 }], 1_000, true).x).toEqual(-126);
    });
  });
});

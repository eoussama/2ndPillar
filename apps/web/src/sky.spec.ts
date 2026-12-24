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

  it("should not go deep at night, whatever its length", () => {
    // In the middle of a night of 14 hours, then of 8.
    expect(at(0.5)).toBeCloseTo(-0.607, 3);
    expect(getHeight(0, 4, 20)).toBeCloseTo(-0.414, 3);
  });

  it("should be as steep on both sides of the horizon", () => {
    expect(at(sunrise) - at(sunrise - 0.01)).toBeCloseTo(at(sunrise + 0.01) - at(sunrise), 4);
    expect(at(sunset) - at(sunset - 0.01)).toBeCloseTo(at(sunset + 0.01) - at(sunset), 4);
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

    it("should leave some room around what is already there", () => {
      const isMoved = (box: Partial<typeof label>) => {
        const { x, y } = findSpot(label, [{ left: 500, top: 230, width: 10, height: 10, ...box }], 1_000, true);

        return x !== -50 || y !== 26;
      };

      // It goes from 450 to 550, and from 226 to 256.
      expect([{ left: 553 }, { left: 437 }, { top: 259 }, { top: 213 }].map(isMoved)).toEqual([true, true, true, true]);
      expect([{ left: 555 }, { left: 435 }, { top: 261 }, { top: 211 }].map(isMoved)).toEqual([false, false, false, false]);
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

    it("should go farther in every direction", () => {
      const column = { left: 440, top: 0, width: 120, height: 400 };

      expect(findSpot(label, [{ left: 0, top: 165, width: 1_000, height: 300 }], 1_000, false)).toEqual({ x: -50, y: -80 });
      expect(findSpot(label, [column], 1_000, true)).toEqual({ x: 74, y: -15 });
      expect(findSpot(label, [{ ...column, width: 560 }], 1_000, true)).toEqual({ x: -174, y: -15 });
    });

    it("should rather go to the other side than leave the page", () => {
      const line = { left: 0, top: 155, width: 1_000, height: 5 };

      expect(findSpot({ ...label, left: 960 }, [line, { ...line, top: 240 }], 1_000, true)).toEqual({ x: -126, y: -15 });
    });

    it("should cover as little as possible when there is no room at all", () => {
      const everywhere = { left: 0, top: 0, width: 1_000, height: 400 };

      expect(findSpot(label, [everywhere, { ...everywhere, left: 500 }], 1_000, true).x).toEqual(-126);
    });
  });
});

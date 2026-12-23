import { getHeight, toHours } from "./sky";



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
});

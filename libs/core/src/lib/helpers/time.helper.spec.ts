import { toEpochDay } from "./date.helper";
import { parseTimezone, toTimestamp } from "./time.helper";



describe("time helpers", () => {
  describe("parseTimezone", () => {
    it("should get the offset of a time zone", () => {
      expect(parseTimezone("GMT")).toEqual(0);
      expect(parseTimezone("UTC")).toEqual(0);
      expect(parseTimezone("GMT+1")).toEqual(60);
      expect(parseTimezone("UTC+01:00")).toEqual(60);
      expect(parseTimezone("GMT-0")).toEqual(0);
      expect(parseTimezone("+0530")).toEqual(330);
      expect(parseTimezone("utc -3")).toEqual(-180);
      expect(parseTimezone(" GMT+1 ")).toEqual(60);
    });

    it("should not guess the offset of anything else", () => {
      expect(parseTimezone("")).toBeNull();
      expect(parseTimezone("  ")).toBeNull();
      expect(parseTimezone("Africa/Casablanca")).toBeNull();
      expect(parseTimezone("GMT+1:99")).toBeNull();
    });
  });

  describe("toTimestamp", () => {
    it("should place a time on its day", () => {
      const day = toEpochDay(2026, 12, 23);

      expect(toTimestamp(day, "05:53")).toEqual(Date.UTC(2026, 11, 23, 5, 53) / 1000);
      expect(toTimestamp(day, "00:30", 60)).toEqual(Date.UTC(2026, 11, 22, 23, 30) / 1000);
    });
  });
});

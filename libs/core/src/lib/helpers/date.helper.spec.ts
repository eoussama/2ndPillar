import {
  addMonths,
  formatDate,
  fromEpochDay,
  fromMonthIndex,
  getMonthLength,
  getToday,
  getWeekDay,
  parseDate,
  parseGregorianDate,
  toEpochDay,
  toMonthIndex,
} from "./date.helper";



describe("date helper", () => {
  it("should convert Gregorian dates to epoch days and back", () => {
    expect(toEpochDay(1970, 1, 1)).toEqual(0);
    expect(toEpochDay(2026, 12, 23)).toEqual(20810);
    expect(fromEpochDay(20810)).toEqual({ year: 2026, month: 12, day: 23 });
    expect(fromEpochDay(-1)).toEqual({ year: 1969, month: 12, day: 31 });
  });

  it("should get the day of the week", () => {
    expect(getWeekDay(toEpochDay(2026, 12, 23))).toEqual(3);
    expect(getWeekDay(toEpochDay(2026, 12, 27))).toEqual(0);
    expect(getWeekDay(toEpochDay(1969, 12, 28))).toEqual(0);
  });

  it("should get the current date for an offset", () => {
    const now = Date.UTC(2026, 11, 23, 23, 30);

    expect(getToday(0, now)).toEqual(toEpochDay(2026, 12, 23));
    expect(getToday(60, now)).toEqual(toEpochDay(2026, 12, 24));
    expect(getToday(-1440, now)).toEqual(toEpochDay(2026, 12, 22));
  });

  it("should go by the time of the device, in UTC, unless told otherwise", () => {
    const now = jest.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 11, 23, 23, 59));

    expect(getToday()).toEqual(toEpochDay(2026, 12, 23));
    now.mockRestore();
  });

  it("should format dates", () => {
    expect(formatDate({ year: 2026, month: 1, day: 5 })).toEqual("2026-01-05");
    expect(formatDate({ year: 1448, month: 12, day: 30 })).toEqual("1448-12-30");
  });

  it("should move from a month to another", () => {
    expect(toMonthIndex(1448, 1)).toEqual(17376);
    expect(fromMonthIndex(17376)).toEqual({ year: 1448, month: 1 });
    expect(fromMonthIndex(toMonthIndex(1448, 12))).toEqual({ year: 1448, month: 12 });
    expect(addMonths({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(addMonths({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
    expect(addMonths({ year: 2026, month: 6 }, -30)).toEqual({ year: 2023, month: 12 });
  });

  it("should count the days of a month", () => {
    expect([[2026, 12], [2026, 4], [2026, 2], [2028, 2], [2100, 2]].map(([year, month]) => getMonthLength(year, month))).toEqual([31, 30, 28, 29, 28]);
  });

  it("should parse dates", () => {
    expect(parseDate("1448-07-13")).toEqual({ year: 1448, month: 7, day: 13 });
    expect(parseDate("2026-2-3")).toBeNull();
    expect(parseDate("yesterday")).toBeNull();
    expect(parseDate("on 2026-12-23")).toBeNull();
    expect(parseDate("2026-12-23T10:00")).toBeNull();
    expect(parseDate("")).toBeNull();
    expect(parseDate(undefined as unknown as string)).toBeNull();
  });

  it("should parse Gregorian dates that exist only", () => {
    expect(parseGregorianDate("2026-12-23")).toEqual(20810);
    expect(parseGregorianDate("2028-02-29")).toEqual(toEpochDay(2028, 2, 29));
    expect(parseGregorianDate("2026-02-30")).toBeNull();
    expect(parseGregorianDate("2026-13-01")).toBeNull();
    expect(parseGregorianDate("2026-00-10")).toBeNull();
    expect(parseGregorianDate("2026-12-00")).toBeNull();
    expect(parseGregorianDate("2026-12-32")).toBeNull();
    expect(parseGregorianDate("yesterday")).toBeNull();

    // JavaScript takes the years before 100 for ones of the 20th century.
    expect(parseGregorianDate("0050-01-01")).toBeNull();
  });
});

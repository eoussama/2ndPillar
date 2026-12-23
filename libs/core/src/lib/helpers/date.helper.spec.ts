import { formatDate, fromEpochDay, getToday, getWeekDay, parseDate, parseGregorianDate, toEpochDay } from './date.helper';

describe('date helper', () => {
  it('should convert Gregorian dates to epoch days and back', () => {
    expect(toEpochDay(1970, 1, 1)).toEqual(0);
    expect(toEpochDay(2026, 12, 23)).toEqual(20810);
    expect(fromEpochDay(20810)).toEqual({ year: 2026, month: 12, day: 23 });
    expect(fromEpochDay(-1)).toEqual({ year: 1969, month: 12, day: 31 });
  });

  it('should get the day of the week', () => {
    expect(getWeekDay(toEpochDay(2026, 12, 23))).toEqual(3);
    expect(getWeekDay(toEpochDay(2026, 12, 27))).toEqual(0);
    expect(getWeekDay(toEpochDay(1969, 12, 28))).toEqual(0);
  });

  it('should get the current date for an offset', () => {
    const now = Date.UTC(2026, 11, 23, 23, 30);

    expect(getToday(0, now)).toEqual(toEpochDay(2026, 12, 23));
    expect(getToday(60, now)).toEqual(toEpochDay(2026, 12, 24));
    expect(getToday(-1440, now)).toEqual(toEpochDay(2026, 12, 22));
  });

  it('should format dates', () => {
    expect(formatDate({ year: 2026, month: 1, day: 5 })).toEqual('2026-01-05');
    expect(formatDate({ year: 1448, month: 12, day: 30 })).toEqual('1448-12-30');
  });

  it('should parse dates', () => {
    expect(parseDate('1448-07-13')).toEqual({ year: 1448, month: 7, day: 13 });
    expect(parseDate('2026-2-3')).toBeNull();
    expect(parseDate('yesterday')).toBeNull();
    expect(parseDate(undefined)).toBeNull();
  });

  it('should parse Gregorian dates that exist only', () => {
    expect(parseGregorianDate('2026-12-23')).toEqual(20810);
    expect(parseGregorianDate('2028-02-29')).toEqual(toEpochDay(2028, 2, 29));
    expect(parseGregorianDate('2026-02-30')).toBeNull();
    expect(parseGregorianDate('2026-13-01')).toBeNull();
  });
});

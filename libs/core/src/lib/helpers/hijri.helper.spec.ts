import { toEpochDay } from './date.helper';
import {
  calculatedFromEpochDay,
  calculatedMonthStart,
  civilFromEpochDay,
  civilToEpochDay,
  fromMonthIndex,
  toMonthIndex
} from './hijri.helper';

describe('hijri helper', () => {
  it('should index months', () => {
    expect(toMonthIndex(1448, 1)).toEqual(17376);
    expect(fromMonthIndex(17376)).toEqual({ year: 1448, month: 1 });
    expect(fromMonthIndex(toMonthIndex(1448, 12))).toEqual({ year: 1448, month: 12 });
  });

  it('should convert civil dates both ways', () => {
    const start = toEpochDay(2000, 1, 1);
    const end = toEpochDay(2040, 1, 1);

    for (let epochDay = start; epochDay < end; epochDay++) {
      const date = civilFromEpochDay(epochDay);

      expect(civilToEpochDay(date.year, date.month, date.day)).toEqual(epochDay);
    }
  });

  it('should calculate known dates', () => {
    expect(calculatedFromEpochDay(toEpochDay(2024, 7, 7))).toEqual({ year: 1446, month: 1, day: 1 });
    expect(calculatedFromEpochDay(toEpochDay(2024, 6, 16))).toEqual({ year: 1445, month: 12, day: 10 });
  });

  it('should calculate month starts', () => {
    expect(calculatedMonthStart(toMonthIndex(1446, 1))).toEqual(toEpochDay(2024, 7, 7));
    expect(calculatedMonthStart(toMonthIndex(1446, 9))).toEqual(toEpochDay(2025, 3, 1));
  });
});

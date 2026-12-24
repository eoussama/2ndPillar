import { toEpochDay, toMonthIndex } from "./date.helper";
import {
  calculatedFromEpochDay,
  calculatedMonthStart,
  civilFromEpochDay,
  civilToEpochDay,
} from "./hijri.helper";



describe("hijri helper", () => {
  it("should convert civil dates both ways", () => {
    const start = civilToEpochDay(1318, 1, 1);
    const end = civilToEpochDay(1501, 1, 1);
    const wrong: number[] = [];

    for (let epochDay = start; epochDay < end; epochDay++) {
      const { year, month, day } = civilFromEpochDay(epochDay);
      const exists = year >= 1318 && year <= 1500 && month >= 1 && month <= 12 && day >= 1 && day <= 30;

      if (!exists || civilToEpochDay(year, month, day) !== epochDay) {
        wrong.push(epochDay);
      }
    }

    expect(wrong).toEqual([]);
  });

  it("should follow the civil calendar", () => {
    expect(civilFromEpochDay(toEpochDay(2024, 7, 8))).toEqual({ year: 1446, month: 1, day: 1 });
    expect(civilFromEpochDay(toEpochDay(2026, 12, 23))).toEqual({ year: 1448, month: 7, day: 13 });
  });

  it("should calculate known dates", () => {
    expect(calculatedFromEpochDay(toEpochDay(2024, 7, 7))).toEqual({ year: 1446, month: 1, day: 1 });
    expect(calculatedFromEpochDay(toEpochDay(2024, 6, 16))).toEqual({ year: 1445, month: 12, day: 10 });
  });

  it("should calculate month starts", () => {
    expect(calculatedMonthStart(toMonthIndex(1446, 1))).toEqual(toEpochDay(2024, 7, 7));
    expect(calculatedMonthStart(toMonthIndex(1446, 9))).toEqual(toEpochDay(2025, 3, 1));

    // One of the few that start two days before the ones of the civil calendar.
    expect(calculatedFromEpochDay(calculatedMonthStart(toMonthIndex(1444, 1)))).toEqual({ year: 1444, month: 1, day: 1 });
  });

  describe("runtimes", () => {
    const day = toEpochDay(2024, 7, 7);
    const civil = { year: 1445, month: 12, day: 30 };

    // What the runtime has is only looked up once.
    const load = async () => {
      jest.resetModules();

      return import("./hijri.helper");
    };

    const mock = (formatter: Partial<Intl.DateTimeFormat>) =>
      jest.spyOn(Intl, "DateTimeFormat").mockImplementation(() => formatter as Intl.DateTimeFormat);

    afterEach(() => jest.restoreAllMocks());

    it("should only look for the calendar and for the start of a month once", async () => {
      const formatToParts = jest.spyOn(Intl.DateTimeFormat.prototype, "formatToParts");
      const DateTimeFormat = jest.spyOn(Intl, "DateTimeFormat");
      const { calculatedFromEpochDay, calculatedMonthStart } = await load();

      expect(calculatedFromEpochDay(day)).toEqual({ year: 1446, month: 1, day: 1 });
      expect(calculatedMonthStart(toMonthIndex(1446, 1))).toEqual(day);

      const { length } = formatToParts.mock.calls;

      expect(calculatedMonthStart(toMonthIndex(1446, 1))).toEqual(day);
      expect(formatToParts).toHaveBeenCalledTimes(length);
      expect(DateTimeFormat).toHaveBeenCalledTimes(1);
    });

    it("should do with the civil calendar when the other one is missing", async () => {
      const formatToParts = jest.fn();

      mock({ resolvedOptions: () => ({ calendar: "gregory" }) as Intl.ResolvedDateTimeFormatOptions, formatToParts });
      expect((await load()).calculatedFromEpochDay(day)).toEqual(civil);
      expect(formatToParts).not.toHaveBeenCalled();

      jest.spyOn(Intl, "DateTimeFormat").mockImplementation(() => {
        throw new RangeError("Invalid calendar");
      });
      expect((await load()).calculatedFromEpochDay(day)).toEqual(civil);
    });

    it("should do with it when a part of the date is missing", async () => {
      const parts = [{ type: "year", value: "1446" }, { type: "month", value: "1" }, { type: "day", value: "1" }] as Intl.DateTimeFormatPart[];

      for (const [index] of parts.entries()) {
        mock({
          resolvedOptions: () => ({ calendar: "islamic-umalqura" }) as Intl.ResolvedDateTimeFormatOptions,
          formatToParts: () => parts.toSpliced(index, 1),
        });

        expect((await load()).calculatedFromEpochDay(day)).toEqual(civil);
      }
    });
  });
});

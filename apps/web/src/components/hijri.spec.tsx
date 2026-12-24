import { Language } from "@2ndpillar/core";
import { setPreferences } from "../preferences";
import { at, click, enter, FakeApi, find, goTo, mountAt, NOW, read, Refusal, settle } from "../testing";
import { Hijri } from "./hijri";



describe("hijri", () => {
  let api: FakeApi;

  const open = async (time = NOW) => mountAt(time, today => <Hijri today={today} />);
  const conversions = () => api.requests.filter(request => request.startsWith("date/convert"));
  const fields = () => ["#convert-day", "#convert-month", "#convert-year"].map(selector => Number(find<HTMLInputElement>(selector).value));
  const result = () => read("#convert-result > *");

  const enterDate = async (day: number, month: number, year: number) => {
    await enter("#convert-year", String(year));
    await enter("#convert-month", String(month));
    await enter("#convert-day", String(day));
  };

  beforeEach(() => {
    api = new FakeApi().install();
  });

  describe("the notable dates", () => {
    it("should list the next ones, in both calendars", async () => {
      await open();

      expect(read("#events li strong")).toEqual(["Isra and Miraj", "Mid-Shaban", "Start of Ramadan", "Laylat al-Qadr", "Eid al-Fitr", "Day of Arafah"]);
      expect(read("#events li em")[0]).toEqual("in 14 days");
      expect(read("#events li small")[0]).toEqual("27 Rajab 1448, Wednesday 6 January 2027");
      expect(api.requests.filter(request => request.startsWith("date/events"))).toEqual(["date/events"]);
    });

    it("should tell which one is today or tomorrow, once the day changes", async () => {
      await open(at(23, 0, 13));
      expect(read("#events li em")[0]).toEqual("tomorrow");

      await goTo(at(0, 0, 14));
      expect(read("#events li em")[0]).toEqual("today");

      // As many as there is room for are left in the year.
      await goTo(at(0, 0, 15));
      expect(read("#events li strong")).toEqual(["Mid-Shaban", "Start of Ramadan", "Laylat al-Qadr", "Eid al-Fitr", "Day of Arafah", "Eid al-Adha"]);
      expect(api.requests).not.toContain("date/events?year=1449");
    });

    it("should go on with the next year", async () => {
      // 1 Shawwal 1448.
      await open(at(10, 0, 76));

      expect(read("#events li")).toHaveLength(6);
      expect(read("#events li strong").slice(0, 4)).toEqual(["Eid al-Fitr", "Day of Arafah", "Eid al-Adha", "Islamic New Year"]);
      expect(api.requests.filter(request => request.startsWith("date/events"))).toEqual(["date/events", "date/events?year=1449"]);
    });

    it("should offer to try again when they could not be loaded", async () => {
      const restore = api.refuse("date/events");

      await open();
      expect(read("#calendar .failure")).toEqual(["This could not be loaded. Try again"]);

      restore();
      await click("#calendar .failure button");
      expect(read("#events li")).toHaveLength(6);
    });
  });

  describe("the converter", () => {
    it("should start with the current date, which is already known", async () => {
      const from = () => ["#from-gregorian", "#from-hijri"].map(selector => find<HTMLInputElement>(selector).checked);

      await open();

      expect(from()).toEqual([true, false]);
      expect(fields()).toEqual([23, 12, 2026]);
      expect(result()).toEqual(["Wednesday 13 Rajab 1448"]);
      expect(conversions()).toEqual([]);

      await click("#from-hijri");
      expect(from()).toEqual([false, true]);
      expect(fields()).toEqual([13, 7, 1448]);
      expect(result()).toEqual(["Wednesday 23 December 2026"]);
      expect(conversions()).toEqual([]);

      await click("#from-gregorian");
      expect(fields()).toEqual([23, 12, 2026]);
    });

    it("should convert from the Gregorian calendar", async () => {
      await open();
      await enterDate(7, 7, 2024);

      expect(conversions().at(-1)).toEqual("date/convert?date=2024-07-07&from=gregorian");
      expect(result()).toEqual(["Sunday 1 Muharram 1446", "Calculated date, the moon may shift it by a day."]);
    });

    it("should convert from the Hijri calendar", async () => {
      await open();
      await click("#from-hijri");
      expect(read("#convert-month option").slice(0, 2)).toEqual(["Muharram", "Safar"]);
      expect(read("#convert-day option")).toHaveLength(30);

      await enterDate(1, 9, 1446);
      expect(conversions().at(-1)).toEqual("date/convert?date=1446-09-01&from=hijri");
      expect(result()[0]).toEqual("Saturday 1 March 2025");
    });

    it("should go on with the same date in the other calendar", async () => {
      await open();
      await enterDate(7, 7, 2024);
      await click("#from-hijri");

      expect(fields()).toEqual([1, 1, 1446]);
      expect(result()[0]).toEqual("Sunday 7 July 2024");

      await click("#from-gregorian");
      expect(fields()).toEqual([7, 7, 2024]);
    });

    it("should only offer the days a month has", async () => {
      await open();
      await enterDate(31, 1, 2024);
      expect(read("#convert-day option")).toHaveLength(31);

      await enter("#convert-month", "2");
      expect(read("#convert-day option")).toHaveLength(29);
      expect(fields()).toEqual([29, 2, 2024]);

      await enter("#convert-year", "2023");
      expect(fields()).toEqual([28, 2, 2023]);
    });

    it("should step from a year to another, within the ones there are", async () => {
      await open();

      const [back, forward] = document.querySelectorAll<HTMLButtonElement>(".stepper button");

      back.click();
      await settle();
      expect(fields()).toEqual([23, 12, 2025]);

      forward.click();
      await settle();
      expect(fields()).toEqual([23, 12, 2026]);

      await enter("#convert-year", "1900");
      expect([back.disabled, forward.disabled]).toEqual([true, false]);

      await enter("#convert-year", "2077");
      expect([back.disabled, forward.disabled]).toEqual([false, true]);

      await click("#from-hijri");
      expect([find("#convert-year").getAttribute("min"), find("#convert-year").getAttribute("max")]).toEqual(["1318", "1500"]);
    });

    it("should tell that a date does not exist", async () => {
      await open();
      await click("#from-hijri");
      api.refuse("date/convert", 400);
      await enter("#convert-day", "30");

      expect(result()).toEqual(["This date does not exist or is out of range."]);
      expect(fields()).toEqual([30, 7, 1448]);
    });

    it("should go back to the current date when one that does not exist cannot be the same in the other calendar", async () => {
      await open();
      await click("#from-hijri");

      const restore = api.refuse("date/convert", 400);

      await enter("#convert-day", "30");
      restore();
      await click("#from-gregorian");

      expect(fields()).toEqual([23, 12, 2026]);
      expect(result()).toEqual(["Wednesday 13 Rajab 1448"]);
    });

    it("should do so even when that is only known afterwards", async () => {
      await open();
      await click("#from-hijri");
      api.on("date/convert", async () => {
        await new Promise((resolve) => {
          setTimeout(resolve, 1_000);
        });
        throw new Refusal(400);
      });

      find<HTMLSelectElement>("#convert-day").value = "30";
      find("#convert-day").dispatchEvent(new Event("change", { bubbles: true }));
      await settle();
      await click("#from-gregorian");
      await settle(1_000);

      expect(fields()).toEqual([23, 12, 2026]);
      expect(result()).toEqual(["Wednesday 13 Rajab 1448"]);
    });

    it("should offer to try again when it could not be converted", async () => {
      await open();

      const restore = api.refuse("date/convert", 502);

      await enter("#convert-year", "2024");
      expect(result()).toEqual(["This could not be loaded. Try again"]);

      restore();
      await click("#convert-result .failure button");
      expect(result()[0]).toEqual("Monday 22 Jumada al-Akhirah 1446");
    });

    it("should convert the date of the device when the times of the day are missing", async () => {
      api.refuse("timings");
      await open();

      expect(conversions()).toEqual(["date/convert?date=2026-12-23&from=gregorian"]);
      expect(fields()).toEqual([23, 12, 2026]);
      expect(result()).toEqual(["Wednesday 13 Rajab 1448"]);
    });

    it("should not have anything to change until there is a date", async () => {
      const release = api.hold("timings");

      await open();
      expect(document.querySelector("#convert-day")).toBeNull();
      expect(result()).toEqual([]);

      release();
      await settle();
      expect(fields()).toEqual([23, 12, 2026]);
    });

    it("should follow the language", async () => {
      await open();
      setPreferences({ lang: Language.Spanish });
      await settle();

      expect(result()).toEqual(["Miércoles 13 de rayab de 1448"]);
    });

    it("should not send its form anywhere", async () => {
      await open();

      const event = new Event("submit", { cancelable: true });

      find("#converter").dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });
  });
});

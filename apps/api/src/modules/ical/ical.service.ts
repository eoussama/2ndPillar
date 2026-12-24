import type { TCity, TEvent, TFastingDay, TPrayerTimes, TTarikh, TTimingTable, TTranslation } from "@2ndpillar/core";
import type { ICalCalendar } from "ical-generator";
import type { TimingsFeedQueryDto } from "./dto";
import {
  addMonths,
  FASTING_NAMES,
  FASTING_WEEK_DAYS,
  formatTarikh,
  fromEpochDay,
  getDayTimes,
  getEvents,
  getFastingDays,
  HijriCalendar,
  Language,
  PRAYERS,
  SECONDS_PER_DAY,
  toTimestamp,
} from "@2ndpillar/core";
import { isDefined, tryCatch } from "@eoussama/core";
import { Injectable } from "@nestjs/common";
import ical, { ICalAlarmType, ICalCalendarMethod, ICalEventStatus, ICalEventTransparency } from "ical-generator";
import { DateService } from "../date";
import { TimingsService } from "../timings";



/**
 * @description
 * How often calendar applications are asked to load a calendar again, in seconds.
 */
export const FEED_TTL = 6 * 3600;

/**
 * @description
 * How long the event of a prayer lasts, in seconds.
 */
const PRAYER_DURATION = 15 * 60;

/**
 * @description
 * Names of the calendars.
 */
const NAMES = {
  timings: { ar: "مواقيت الصلاة", en: "Prayer times", es: "Horarios de oración", fr: "Horaires de prière" },
  events: { ar: "المناسبات الإسلامية", en: "Islamic dates", es: "Fechas islámicas", fr: "Dates islamiques" },
  fasting: { ar: "أيام الصيام", en: "Fasting days", es: "Días de ayuno", fr: "Jours de jeûne" },
} satisfies Record<string, TTranslation>;

/**
 * @description
 * Where the content of the calendars comes from.
 */
const SOURCE: TTranslation = {
  ar: "المصدر: وزارة الأوقاف والشؤون الإسلامية",
  en: "Source: Moroccan Ministry of Habous and Islamic Affairs",
  es: "Fuente: Ministerio de Habús y Asuntos Islámicos de Marruecos",
  fr: "Source : ministère des Habous et des Affaires islamiques du Maroc",
};

/**
 * @description
 * What is said of dates that were not announced yet.
 */
const ESTIMATED: TTranslation = {
  ar: "تاريخ محسوب، قد يتغير بيوم حسب رؤية الهلال.",
  en: "Calculated date, it may move by a day depending on the sighting of the moon.",
  es: "Fecha calculada, puede variar un día según el avistamiento de la luna.",
  fr: "Date calculée, elle peut varier d'un jour selon l'observation de la lune.",
};

/**
 * @description
 * Builds the calendars people subscribe to from their calendar application.
 *
 * The same content always results in the very same calendar: identifiers let applications
 * update events rather than duplicate them, and unchanged calendars are not sent again.
 */
@Injectable()
export class IcalService {
  // #region Constructor

  constructor(
    private readonly dateService: DateService,
    private readonly timingsService: TimingsService,
  ) { }

  // #endregion

  // #region Methods

  /**
   * @description
   * Gets the calendar of the prayer times of a city,
   * for the current month and for the following one once it is published.
   *
   * @param options The options of the calendar.
   * @returns The content of the calendar.
   * @throws {NotFoundException} When the city does not exist or the current month is not published.
   */
  async getTimings(options: TimingsFeedQueryDto): Promise<string> {
    const tables = await this.getTables(options.city);
    const { city } = tables[0];
    const calendar = this.createCalendar(`${NAMES.timings[options.lang]} · ${city.names[options.lang]}`, options.lang);
    const reminders = this.getReminders(options);

    for (const table of tables) {
      const offset = this.timingsService.getOffset(table.timezone);

      for (const day of table.days) {
        this.addDay(calendar, city, day, offset, options.lang, reminders);
      }
    }

    return calendar.toString();
  }

  /**
   * @description
   * Gets the calendar of the notable dates of
   * the current Hijri year and of the following one.
   *
   * @param lang The language of the calendar.
   * @returns The content of the calendar.
   */
  async getEvents(lang: Language): Promise<string> {
    const { hijri, today, years } = await this.getYears();
    const calendar = this.createCalendar(NAMES.events[lang], lang);

    for (const event of years.flatMap(year => getEvents(hijri, year, today))) {
      this.addEvent(calendar, event, lang);
    }

    return calendar.toString();
  }

  /**
   * @description
   * Gets the calendar of the days it is recommended to fast,
   * for the current Hijri year and for the following one.
   *
   * @param lang The language of the calendar.
   * @returns The content of the calendar.
   */
  async getFasting(lang: Language): Promise<string> {
    const { hijri, years } = await this.getYears();
    const calendar = this.createCalendar(NAMES.fasting[lang], lang);

    for (const day of years.flatMap(year => getFastingDays(hijri, year))) {
      this.addFastingDay(calendar, day, lang);
    }

    return calendar.toString();
  }

  /**
   * @description
   * Gets the Hijri years a calendar is about, which are the current one and the following one.
   *
   * @returns The years that can be calculated, along with the Hijri calendar and the current date.
   */
  private async getYears(): Promise<{ hijri: HijriCalendar; today: number; years: number[] }> {
    const hijri = await this.dateService.getCalendar();
    const today = this.dateService.getToday();
    const { year } = hijri.toHijri(today);

    return { hijri, today, years: [year, year + 1].filter(HijriCalendar.isSupported) };
  }

  /**
   * @description
   * Gets the timing tables of the current month and of the following one.
   *
   * @param city The identifier of the city.
   * @returns The prayer times of the months, in order.
   * @throws {NotFoundException} When the city does not exist or the current month is not published.
   */
  private async getTables(city?: number): Promise<TTimingTable[]> {
    const today = fromEpochDay(this.dateService.getToday());
    const following = addMonths(today, 1);

    const [current, [, next]] = await Promise.all([
      this.timingsService.getMonth(city, today.year, today.month),
      tryCatch(this.timingsService.getMonth(city, following.year, following.month)),
    ]);

    return next ? [current, next] : [current];
  }

  /**
   * @description
   * Tells what a calendar includes, and when to remind of it.
   *
   * @param options The options of the calendar.
   * @returns The number of minutes to be reminded of each prayer before it, undefined for not to be.
   */
  private getReminders(options: TimingsFeedQueryDto): Map<string, number | undefined> {
    const { alarm, prayers = PRAYERS.join(","), sunrise } = options;

    const reminders = new Map(prayers.split(",").map((prayer) => {
      const [id, own] = prayer.split(":");

      return [id, own === undefined ? alarm : Number(own)];
    }));

    return sunrise ? reminders.set("sunrise", undefined) : reminders;
  }

  /**
   * @description
   * Creates a calendar.
   *
   * @param name The name of the calendar.
   * @param lang The language of the calendar.
   * @returns The calendar, without any events.
   */
  private createCalendar(name: string, lang: Language): ICalCalendar {
    return ical({
      name,
      description: SOURCE[lang],
      prodId: { company: "2ndPillar", product: "2ndPillar", language: lang },
      method: ICalCalendarMethod.PUBLISH,
      ttl: FEED_TTL,
    });
  }

  /**
   * @description
   * Adds the prayers of a day to a calendar.
   *
   * @param calendar The calendar.
   * @param city The city.
   * @param day The prayer times of the day.
   * @param offset The offset of the times from UTC, in minutes.
   * @param lang The language of the calendar.
   * @param reminders What to include, and when to remind of it.
   */
  private addDay(calendar: ICalCalendar, city: TCity, day: TPrayerTimes, offset: number, lang: Language, reminders: Map<string, number | undefined>): void {
    const { gregorian, hijri, timestamp } = day.date;

    for (const { id, name, time } of getDayTimes(day).filter(({ id }) => reminders.has(id))) {
      const alarm = reminders.get(id);
      const start = toTimestamp(timestamp / SECONDS_PER_DAY, time, offset);

      calendar.createEvent({
        id: `${gregorian.date}-${id}-${city.id}@2ndpillar`,
        stamp: this.getStamp(timestamp),
        start: new Date(start * 1000),
        end: new Date((start + PRAYER_DURATION) * 1000),
        summary: name[lang],
        location: city.names[lang],
        description: formatTarikh(hijri, lang),
        // Nobody is busy for having subscribed to a calendar.
        transparency: ICalEventTransparency.TRANSPARENT,
        alarms: isDefined(alarm)
          ? [{ type: ICalAlarmType.display, triggerBefore: alarm * 60, description: name[lang] }]
          : [],
      });
    }
  }

  /**
   * @description
   * Adds a notable date to a calendar.
   *
   * @param calendar The calendar.
   * @param event The notable date.
   * @param lang The language of the calendar.
   */
  private addEvent(calendar: ICalCalendar, event: TEvent, lang: Language): void {
    const { hijri, estimated } = event.date;

    this.addWholeDay(calendar, event.date, {
      id: `${hijri.year}-${event.id}`,
      summary: event.name[lang],
      description: [formatTarikh(hijri, lang), ...(estimated ? [ESTIMATED[lang]] : [])],
      estimated,
    });
  }

  /**
   * @description
   * Adds a day it is recommended to fast to a calendar.
   *
   * @param calendar The calendar.
   * @param day The day.
   * @param lang The language of the calendar.
   */
  private addFastingDay(calendar: ICalCalendar, day: TFastingDay, lang: Language): void {
    const { hijri, gregorian, estimated } = day.date;
    const [name, ...others] = day.reasons.map(reason => FASTING_NAMES[reason][lang]);

    // The days of a Hijri month move along with it once it is announced, the ones of the week don't.
    const isMoving = !Object.values(FASTING_WEEK_DAYS).includes(day.reasons[0]);

    this.addWholeDay(calendar, day.date, {
      id: `fasting-${isMoving ? hijri.date : gregorian.date}`,
      summary: name,
      description: [...others, formatTarikh(hijri, lang), ...(isMoving && estimated ? [ESTIMATED[lang]] : [])],
      estimated: isMoving && estimated,
    });
  }

  /**
   * @description
   * Adds something that lasts all day to a calendar.
   *
   * @param calendar The calendar.
   * @param date The date.
   * @param event What there is on that day.
   * @param event.id What tells it apart from the others.
   * @param event.summary Its name.
   * @param event.description What there is to say about it, line by line.
   * @param event.estimated Whether it may move.
   */
  private addWholeDay(calendar: ICalCalendar, date: TTarikh, event: { id: string; summary: string; description: string[]; estimated: boolean }): void {
    const { timestamp } = date;

    calendar.createEvent({
      id: `${event.id}@2ndpillar`,
      stamp: this.getStamp(timestamp),
      start: new Date(timestamp * 1000),
      end: new Date((timestamp + SECONDS_PER_DAY) * 1000),
      allDay: true,
      summary: event.summary,
      description: event.description.join("\n"),
      status: event.estimated ? ICalEventStatus.TENTATIVE : ICalEventStatus.CONFIRMED,
      transparency: ICalEventTransparency.TRANSPARENT,
    });
  }

  /**
   * @description
   * Gets when an event is said to have been written: the current time would make the
   * calendar a different one every time, so the date of the event is used instead.
   *
   * @param timestamp The Unix timestamp (seconds) of the date of the event.
   * @returns The date to stamp the event with.
   */
  private getStamp(timestamp: number): Date {
    return new Date(timestamp * 1000);
  }

  // #endregion
}

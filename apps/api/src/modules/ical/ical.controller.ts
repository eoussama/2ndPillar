import { applyDecorators, Controller, Get, Header, HttpStatus, Query } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ApiFailure, CacheFor, Raw, ThrottleFeed } from "../../core";
import { EventsFeedQueryDto, TimingsFeedQueryDto } from "./dto";
import { IcalService } from "./ical.service";



/**
 * @description
 * How long a calendar can be reused, in seconds.
 */
const MAX_AGE = 3600;

/**
 * @description
 * Sends what a route returns as an iCalendar file.
 *
 * @param name The name of the file.
 * @returns The decorator.
 */
function Feed(name: string) {
  return applyDecorators(
    Raw(),
    ThrottleFeed(),
    CacheFor(MAX_AGE),
    Header("Content-Type", "text/calendar; charset=utf-8"),
    Header("Content-Disposition", `inline; filename="${name}"`),
    // Failures are still sent as JSON.
    ApiOkResponse({
      description: "The calendar, in the iCalendar format (RFC 5545).",
      content: {
        "text/calendar": {
          schema: { type: "string", example: "BEGIN:VCALENDAR\r\nVERSION:2.0\r\n…\r\nEND:VCALENDAR" },
        },
      },
    }),
  );
}

@ApiTags("Calendar feeds")
@Controller("ical")
export class IcalController {
  // #region Constructor

  constructor(private readonly icalService: IcalService) { }

  // #endregion

  // #region Routes

  @Get("timings.ics")
  @Feed("prayer-times.ics")
  @ApiOperation({
    summary: "Subscribe to the prayer times",
    description: [
      "Gets the prayer times of a city as a calendar to subscribe to, for the current month and for the following one once it is published.",
      "On iOS and macOS, open the address with `webcal://` instead of `https://`. On Android, add it to Google Calendar from a computer, under *Other calendars*, *From URL*.",
      "Google Calendar ignores the reminders of the calendars it subscribes to: set them from its own settings.",
    ].join("\n\n"),
  })
  @ApiFailure(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.BAD_GATEWAY)
  async timings(@Query() query: TimingsFeedQueryDto) {
    return this.icalService.getTimings(query);
  }

  @Get("events.ics")
  @Feed("islamic-dates.ics")
  @ApiOperation({
    summary: "Subscribe to the notable dates",
    description: "Gets the notable dates of the current Hijri year and of the following one as a calendar to subscribe to. Dates that were not announced yet are calculated, and are updated once they are.",
  })
  @ApiFailure(HttpStatus.BAD_REQUEST)
  async events(@Query() query: EventsFeedQueryDto) {
    return this.icalService.getEvents(query.lang);
  }

  @Get("fasting.ics")
  @Feed("fasting-days.ics")
  @ApiOperation({
    summary: "Subscribe to the fasting days",
    description: [
      "Gets the days it is recommended to fast as a calendar to subscribe to: Ashura, the Day of Arafah, the Mondays, the Thursdays, and the 13th, the 14th and the 15th of each Hijri month, for the current Hijri year and for the following one.",
      "Ramadan is left out, as well as the days it is forbidden to fast: both Eids, and the three days that follow Eid al-Adha.",
    ].join("\n\n"),
  })
  @ApiFailure(HttpStatus.BAD_REQUEST)
  async fasting(@Query() query: EventsFeedQueryDto) {
    return this.icalService.getFasting(query.lang);
  }

  // #endregion
}

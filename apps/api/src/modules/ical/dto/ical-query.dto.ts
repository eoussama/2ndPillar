import { Language, PRAYERS } from "@2ndpillar/core";
import { ApiPropertyOptional, IntersectionType } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsBoolean, IsEnum, IsInt, IsOptional, Matches, Max, Min } from "class-validator";
import { ToNumber } from "../../../core";
import { CityQueryDto } from "../../timings/dto";



/**
 * @description
 * A prayer, which may come with its own reminder.
 */
const PRAYER = `(?:${PRAYERS.join("|")})(?::(?:[0-5]?\\d|60))?`;

/**
 * @description
 * Prayers, each of which may come with its own reminder: `fajr:30,maghrib`.
 */
const PRAYER_LIST = new RegExp(`^${PRAYER}(?:,${PRAYER})*$`);

export class EventsFeedQueryDto {
  @ApiPropertyOptional({
    description: "Language of the calendar.",
    enum: Language,
    enumName: "Language",
    default: Language.Arabic,
    example: Language.English,
  })
  @IsOptional()
  @IsEnum(Language)
  lang: Language = Language.Arabic;
}

export class TimingsFeedQueryDto extends IntersectionType(CityQueryDto, EventsFeedQueryDto) {
  @ApiPropertyOptional({
    description: "Number of minutes before a prayer to be reminded of it, 0 being the time of the prayer itself. There are no reminders by default.",
    minimum: 0,
    maximum: 60,
    example: 10,
  })
  @IsOptional()
  @ToNumber()
  @IsInt()
  @Min(0)
  @Max(60)
  alarm?: number;

  @ApiPropertyOptional({
    description: "The prayers to include, all of them by default. A number of minutes after one replaces `alarm` for it: `fajr:30,maghrib` reminds of the Fajr half an hour before.",
    pattern: PRAYER_LIST.source,
    example: "fajr:30,maghrib",
  })
  @IsOptional()
  @Matches(PRAYER_LIST, { message: "prayers must be a list of fajr, dhuhr, asr, maghrib or isha, each of which may come with its own reminder, such as fajr:30,maghrib" })
  prayers?: string;

  @ApiPropertyOptional({ description: "Whether to include the sunrise.", default: false, example: false })
  @IsOptional()
  @Transform(({ value }) => ({ true: true, false: false })[String(value)] ?? value)
  @IsBoolean()
  sunrise?: boolean = false;
}
